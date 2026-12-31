import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  LocateFixed,
  Check,
  MapPin,
  FileText,
  Image as ImageIcon,
} from 'lucide-react'
import { api, issueForm } from '../services/api'
import { categories } from '../data/samples'
import TargetTime from '../components/TargetTime'

async function decodePhoto(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      if (
        !Number.isFinite(bitmap.width) ||
        !Number.isFinite(bitmap.height) ||
        !bitmap.width ||
        !bitmap.height
      ) {
        bitmap.close()
        throw new Error('This photo has no readable image data.')
      }
      return bitmap
    } catch {
      // Fall back to the browser image decoder when ImageBitmap rejects a valid photo.
    }
  }

  const url = URL.createObjectURL(file)
  const image = new Image()
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () =>
        reject(new Error('Could not read this photo. Try saving it as a JPG.'))
      image.src = url
    })
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error('This photo has no readable image data.')
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      draw: (context, width, height) =>
        context.drawImage(image, 0, 0, width, height),
      close: () => URL.revokeObjectURL(url),
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

export default function ReportIssue({ demo }) {
  const [form, setForm] = useState({
    title: '',
    category: '',
    description: '',
    ward: '',
    location: '',
  })
  const [file, setFile] = useState(null)
  const [photoSizes, setPhotoSizes] = useState(null)
  const [photo, setPhoto] = useState('')
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [locating, setLocating] = useState(false)
  const [gpsAccuracy, setGpsAccuracy] = useState(null)
  const [optimizing, setOptimizing] = useState(false)
  const photoInFlight = useRef(false)
  const submitInFlight = useRef(false)
  const navigate = useNavigate()
  useEffect(() => {
    const url = file ? URL.createObjectURL(file) : ''
    setPhoto(url)
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [file])
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  })
  async function useExample() {
    setBusy(true)
    try {
      const response = await fetch('/civic_pothole_whitefield.webp')
      if (!response.ok) throw new Error('Sample photo unavailable')
      const blob = await response.blob()
      setFile(new File([blob], 'pothole.webp', { type: 'image/webp' }))
      setPhotoError('')
      setPhotoSizes({ original: blob.size, uploaded: blob.size })
      setForm({
        title: 'Pothole at the school gate',
        category: 'Pothole / Road Damage',
        description:
          'A deep pothole at the crossing caused a scooter accident. The broken edge is dangerous for pedestrians.',
        ward: 'Indiranagar',
        location: 'School crossing, 12th Main',
      })
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  function locate() {
    if (!navigator.geolocation)
      return setError('Location is unavailable. Enter the landmark instead.')
    setLocating(true)
    setError('')
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = position?.coords
          if (
            !Number.isFinite(coords?.latitude) ||
            !Number.isFinite(coords?.longitude) ||
            coords.latitude < -90 ||
            coords.latitude > 90 ||
            coords.longitude < -180 ||
            coords.longitude > 180
          ) {
            setError(
              'GPS returned an invalid location. Enter the landmark instead.',
            )
          } else {
            setForm((prev) => ({
              ...prev,
              latitude: coords.latitude,
              longitude: coords.longitude,
            }))
            setGpsAccuracy(
              Number.isFinite(coords.accuracy) && coords.accuracy >= 0
                ? coords.accuracy
                : null,
            )
          }
          setLocating(false)
        },
        (geoError) => {
          const message =
            geoError?.code === 1
              ? 'Location permission was declined. Allow location in your browser or enter the landmark instead.'
              : geoError?.code === 3
                ? 'GPS took too long. Try again or enter the landmark instead.'
                : 'GPS is unavailable. You can still report using a landmark.'
          setError(message)
          setLocating(false)
        },
        { timeout: 12000, maximumAge: 60000, enableHighAccuracy: true },
      )
    } catch {
      setError(
        'Location is blocked in this browser. Enter the landmark instead.',
      )
      setLocating(false)
    }
  }
  async function choose(e) {
    const image = e.target.files[0]
    if (!image) return
    e.target.value = ''
    if (photoInFlight.current) return
    photoInFlight.current = true
    // A replacement is transactional: keep the last prepared photo until
    // the new image has passed validation and been processed successfully.
    setPhotoError('')
    const mime = image.type.toLowerCase()
    const extension = image.name.toLowerCase().split('.').pop()
    const inferredMime = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    }[extension]
    const isHeic =
      /\.(heic|heif)$/i.test(image.name) ||
      mime.startsWith('image/heic') ||
      mime.startsWith('image/heif')
    const supportedMime = ['image/jpeg', 'image/png', 'image/webp'].includes(
      mime,
    )
      ? mime
      : inferredMime
    const baseName = (image.name || '').replace(/\.[^.]+$/, '') || 'civic-photo'
    if (!supportedMime && !isHeic) {
      setPhotoError('Choose a JPG, PNG, WebP, or HEIC photo.')
      photoInFlight.current = false
      return
    }
    if (!image.size || image.size > 12582912) {
      setPhotoError('Choose a photo up to 12 MB.')
      photoInFlight.current = false
      return
    }
    setOptimizing(true)
    try {
      let source =
        supportedMime && mime !== supportedMime
          ? new File([image], image.name || `civic-photo.${extension}`, {
              type: supportedMime,
            })
          : image
      if (isHeic) {
        try {
          const { default: convertHeic } = await import('heic2any')
          const converted = await convertHeic({
            blob: image,
            toType: 'image/jpeg',
            quality: 0.86,
          })
          const jpeg = Array.isArray(converted) ? converted[0] : converted
          if (!jpeg) throw new Error()
          source = new File([jpeg], `${baseName}.jpg`, { type: 'image/jpeg' })
        } catch {
          throw new Error(
            'Could not convert this HEIC photo. Try saving it as a JPG.',
          )
        }
      }
      const bitmap = await decodePhoto(source)
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
      let optimized = source
      if (source.size > 5 * 1024 * 1024 || scale < 1) {
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(bitmap.width * scale))
        canvas.height = Math.max(1, Math.round(bitmap.height * scale))
        try {
          const context = canvas.getContext('2d')
          if (!context)
            throw new Error('Photo processing is unavailable in this browser.')
          if (bitmap.draw) bitmap.draw(context, canvas.width, canvas.height)
          else context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
          const toBlob = (type, quality) =>
            new Promise((resolve, reject) => {
              canvas.toBlob(
                (blob) =>
                  blob
                    ? resolve(blob)
                    : reject(new Error('Could not resize this photo.')),
                type,
                quality,
              )
            })
          optimized = await toBlob('image/webp', 0.82)
          if (optimized.type !== 'image/webp')
            optimized = await toBlob('image/jpeg', 0.8)
          if (optimized.size > 5 * 1024 * 1024)
            optimized = await toBlob(optimized.type, 0.64)
        } finally {
          bitmap.close()
          canvas.width = 0
          canvas.height = 0
        }
      } else {
        bitmap.close()
      }
      if (!['image/webp', 'image/png', 'image/jpeg'].includes(optimized.type))
        throw new Error(
          'Could not convert this photo. Choose a JPG, PNG or WebP image.',
        )
      if (optimized.size > 5 * 1024 * 1024)
        throw new Error(
          'This photo is still over 5 MB after resizing. Choose a smaller image.',
        )
      const extension =
        optimized.type === 'image/webp'
          ? 'webp'
          : optimized.type === 'image/png'
            ? 'png'
            : 'jpg'
      setFile(
        new File([optimized], `${baseName}.${extension}`, {
          type: optimized.type,
        }),
      )
      setPhotoSizes({ original: image.size, uploaded: optimized.size })
    } catch (err) {
      setPhotoError(
        err.message ||
          'Could not read this photo. Choose a JPG, PNG or WebP image.',
      )
    } finally {
      setOptimizing(false)
      photoInFlight.current = false
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (submitInFlight.current || busy || locating || optimizing) return
    submitInFlight.current = true
    setError('')
    setBusy(true)
    try {
      if (preview) {
        const { issue } = await api('/issues', {
          method: 'POST',
          body: issueForm(form, file),
        })
        navigate('/issues/' + issue.issueId, {
          replace: true,
          state: { created: true },
        })
      } else {
        if (
          form.title.trim().length < 5 ||
          form.description.trim().length < 15 ||
          form.location.trim().length < 3
        )
          throw new Error(
            'Use at least 5 characters for the title, 15 for details and 3 for the landmark.',
          )
        const result = await api('/issues/preview', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            category: form.category || undefined,
            hasImage: Boolean(file),
          }),
        })
        setPreview(result)
        window.scrollTo(0, 0)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      submitInFlight.current = false
      setBusy(false)
    }
  }
  const triage = preview?.triage
  return (
    <main className="shell filing">
      <aside>
        <p className="kicker">{preview ? '02 / Review' : '01 / Details'}</p>
        <h1>{preview ? 'Check your report' : 'Report an issue'}</h1>
        <p className="hint mt-3">
          {preview
            ? 'Nothing has been submitted yet.'
            : 'The title and area appear publicly. Leave out names, faces and contact details.'}
        </p>
        <ol className="checklist">
          {[
            [
              FileText,
              'Issue details',
              form.title.trim().length >= 5 &&
                form.description.trim().length >= 15,
            ],
            [MapPin, 'Location', form.location.trim().length >= 3],
            [ImageIcon, 'Photo (optional)', Boolean(file)],
          ].map(([Icon, label, done]) => (
            <li data-ready={done} key={label}>
              <span>{done ? <Check size={17} /> : <Icon size={17} />}</span>
              {label}
            </li>
          ))}
        </ol>
      </aside>
      <form onSubmit={submit} className="panel mt-7 p-5 sm:p-8">
        <fieldset disabled={busy || optimizing} className="space-y-5">
          {!preview ? (
            <>
              {demo && !file && !Object.values(form).some(Boolean) && (
                <button type="button" className="textlink" onClick={useExample}>
                  Use a sample report and photo
                </button>
              )}
              <label>
                Short title
                <input
                  className="input"
                  required
                  minLength={5}
                  maxLength={120}
                  placeholder="Pothole outside the school gate"
                  {...field('title')}
                />
              </label>
              <label>
                Category
                <select className="input" {...field('category')}>
                  <option value="">Suggest from my description</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Details
                <textarea
                  className="input"
                  required
                  rows={4}
                  minLength={15}
                  maxLength={3000}
                  placeholder="What happened and who is affected? At least 15 characters."
                  {...field('description')}
                />
              </label>
              <label>
                Street or landmark
                <input
                  className="input"
                  required
                  minLength={3}
                  maxLength={500}
                  {...field('location')}
                />
              </label>
              <label>
                Area or ward (optional)
                <input className="input" maxLength={120} {...field('ward')} />
              </label>
              <button
                type="button"
                className="textlink"
                disabled={locating}
                onClick={
                  form.latitude == null
                    ? locate
                    : () => {
                        setForm({
                          ...form,
                          latitude: undefined,
                          longitude: undefined,
                        })
                        setGpsAccuracy(null)
                      }
                }
              >
                <LocateFixed size={17} />
                {locating
                  ? 'Locating…'
                  : form.latitude == null
                    ? 'Attach current GPS location'
                    : 'Remove GPS pin'}
              </button>
              {form.latitude != null && form.longitude != null && (
                <div className="gps-card" role="status">
                  <MapPin size={20} aria-hidden="true" />
                  <div>
                    <b>GPS pin attached</b>
                    <p className="hint">
                      {Number.isFinite(gpsAccuracy)
                        ? 'About ' +
                          Math.max(1, Math.round(gpsAccuracy)) +
                          ' m accuracy.'
                        : 'GPS accuracy could not be determined.'}{' '}
                      The precise pin is saved with your report and left out of
                      public summaries.
                    </p>
                    <a
                      className="textlink"
                      href={`https://www.openstreetmap.org/?mlat=${form.latitude}&mlon=${form.longitude}#map=17/${form.latitude}/${form.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Check this pin on OpenStreetMap ↗
                    </a>
                  </div>
                </div>
              )}
              <label className="upload">
                <Camera />
                {optimizing
                  ? 'Preparing photo on this device…'
                  : file
                    ? 'Choose a different photo'
                    : 'Add a photo · JPG, PNG, WebP or HEIC up to 12 MB. Prepared on this device.'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  className="sr-only"
                  aria-label={file ? 'Replace report photo' : 'Add report photo'}
                  aria-describedby="report-photo-help"
                  onChange={choose}
                />
              </label>
              <p id="report-photo-help" className="hint">
                Photos are optional. Choose a safe image without faces or contact details.
                {file && ' Your current photo stays attached until a replacement is ready.'}
              </p>
              {photoError && (
                <p className="alert" role="alert">
                  {photoError}{file && ' Your previous photo is still attached.'}
                </p>
              )}
              {file && photoSizes && (
                <p className="hint" role="status">
                  Photo ready · original{' '}
                  {(photoSizes.original / 1048576).toFixed(1)}
                  MB · upload {(photoSizes.uploaded / 1048576).toFixed(1)} MB.
                </p>
              )}
            </>
          ) : (
            <>
              <h2>{form.title}</h2>
              <p>{form.description}</p>
              <p>
                {form.location} {form.ward}
              </p>
              <div className="notice">
                <b>
                  {triage.category} · {triage.severity} priority
                </b>
                <p>{triage.department}</p>
                <TargetTime value={triage.targetResolutionAt} />
                <div className="row mt-5">
                  <b>Priority score</b>
                  <strong>{triage.priorityScore} / 100</strong>
                </div>
                <progress
                  className="score"
                  aria-label="Priority score"
                  value={triage.priorityScore}
                  max={100}
                />
                <details>
                  <summary>How was this calculated?</summary>
                  <p>
                    {form.category
                      ? 'You selected this category.'
                      : triage.triage.explanation.split(';')[0] + '.'}
                  </p>
                  <ul className="score-lines">
                    <li className="row">
                      Starting score <b>35</b>
                    </li>
                    {triage.triage.safetyKeywords.map((word) => (
                      <li className="row" key={word}>
                        Safety term “{word}” <b>+20</b>
                      </li>
                    ))}
                    {file && (
                      <li className="row">
                        Photo attached <b>+5</b>
                      </li>
                    )}
                  </ul>
                  <p className="hint">
                    Scores stop at 100. Photos count as evidence. Image contents
                    are not analysed.
                  </p>
                </details>
              </div>
              {preview.possibleDuplicates.length > 0 && (
                <div className="space-y-2">
                  <b>Similar reports found</b>
                  <p>Check these reports before submitting a separate issue.</p>
                  {preview.possibleDuplicates.map((item) => (
                    <Link
                      className="textlink"
                      key={item.issueId}
                      target="_blank"
                      rel="noopener"
                      to={'/issues/' + item.issueId}
                    >
                      {item.title} ↗
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
          {photo && (
            <div>
              <img
                src={photo}
                className="max-h-64 rounded-xl"
                alt="Report evidence"
              />
              {!preview && (
                <button
                  type="button"
                  className="textlink mt-2"
                  onClick={() => {
                    setFile(null)
                    setPhotoSizes(null)
                    setPhotoError('')
                  }}
                >
                  Remove photo
                </button>
              )}
            </div>
          )}
          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}
          <div className="row pt-2">
            {preview ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setPreview(null)
                  setError('')
                }}
              >
                Edit
              </button>
            ) : (
              <Link to="/">Cancel</Link>
            )}
            <button
              disabled={locating || busy || optimizing}
              className="btn-primary"
            >
              {optimizing
                ? 'Preparing photo…'
                : busy
                  ? 'Please wait…'
                  : preview
                    ? 'Submit report'
                    : 'Review report'}
              <ArrowRight size={17} />
            </button>
          </div>
        </fieldset>
      </form>
    </main>
  )
}
