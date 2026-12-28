import { useId } from 'react'

// A layered Bengaluru streetscape. All coordinates use the same 800 × 460 artboard.
export default function Cityscape({ evening }) {
  const id = useId().replaceAll(':', '')
  const ref = (name) => 'url(#' + id + name + ')'
  const trees = [
    [30, 426, 0.61],
    [98, 423, 1],
    [173, 429, 0.52],
    [582, 422, 0.8],
    [676, 427, 0.52],
    [762, 430, 1.28],
  ]
  return (
    <svg className="cityscape" viewBox="0 0 800 460" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'sun'} x2="0" y2="1">
          <stop stopColor={evening ? '#fff4b2' : '#ffda65'} />
          <stop offset="1" stopColor={evening ? '#ff8342' : '#ffae28'} />
        </linearGradient>
        <linearGradient id={id + 'headlamp'}>
          <stop stopColor="#fff5af" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff5af" stopOpacity="0" />
        </linearGradient>
        <pattern
          id={id + 'windows'}
          width={evening ? 42 : 14}
          height={evening ? 54 : 18}
          patternUnits="userSpaceOnUse"
        >
          {evening && (
            <>
              <path fill="#ffe29a" d="M18 5h6v8h-6zm14 18h6v8h-6zM4 41h6v8H4Z" />
              <path fill="#8990cd" d="M4 23h6v8H4Zm14 0h6v8h-6zm0 18h6v8h-6zM32 5h6v8h-6Z" />
            </>
          )}
          <path d="M4 5h6v8H4Z" fill="#fcfdff" opacity=".55" />
        </pattern>
        <g id={id + 'tree'}>
          <path
            fill={evening ? '#167677' : '#187e78'}
            d="M-8-67Q-59-45-67-91Q-108-95-78-129Q-75-159-40-153Q-19-188 8-167Q41-178 44-148Q89-148 79-113Q100-74 53-77Q29-56-8-67"
          />
          <path
            fill={evening ? '#114262' : '#0c525b'}
            d="M-8-67Q-59-45-67-91Q-100-94-85-116Q-65-102-50-114Q-22-96-1-121Q30-99 48-126Q69-117 79-134Q86-124 79-113Q100-74 53-77Q29-56-8-67"
          />
          <path fill="#0f3151" d="M-6 0l3-65-43-42 43 31 4-62 6 54 46-32L7-73 8 0Z" />
          <path
            stroke="#81be92"
            strokeWidth="4"
            fill="none"
            d="M-62-128q6-7 14-5m19-17q7-8 16-3m34 19q8-8 13-6"
          />
        </g>
        <g id={id + 'cloud'} fill={evening ? '#ffd0b2' : 'white'} opacity={evening ? '.35' : '.8'}>
          <path d="M0 0q3-12 30-12q9-36 48-17q17-2 23 14q19-2 23 10q22 0 33 5Z" />
          <rect x="26" y="6" width="56" height="3" rx="2" />
        </g>
      </defs>
      {evening && (
        <g fill="#fff1bd">
          {[
            [46, 73],
            [116, 34],
            [162, 165],
            [232, 20],
            [285, 63],
            [519, 33],
            [632, 48],
            [722, 126],
            [71, 200],
            [320, 14],
            [694, 70],
            [552, 114],
            [390, 25],
          ].map(([x, y], i) =>
            i % 3 ? (
              <circle key={x} cx={x} cy={y} r={i % 2 ? 1.4 : 2.2} />
            ) : (
              <path
                key={x}
                transform={'translate(' + x + ' ' + y + ')'}
                d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"
              />
            ),
          )}
          <circle cx="405" cy="218" r="205" opacity=".07" />
          <circle cx="405" cy="218" r="188" opacity=".11" />
        </g>
      )}
      <circle cx="405" cy="218" r="174" fill={ref('sun')} />
      <use href={'#' + id + 'cloud'} transform="translate(43 157) scale(.86)" />
      <use href={'#' + id + 'cloud'} transform="translate(534 98) scale(1.26)" />
      <use href={'#' + id + 'cloud'} transform="translate(208 191) scale(.56)" />
      <path
        stroke={evening ? '#191f55' : '#123158'}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        d="M170 77q11-3 21 9q6-14 20-15m11-26q10-1 15 7q5-11 15-9m-21 66q8-2 14 6q5-10 14-8M605 150q10-1 16 8q5-11 17-10"
      />
      <g fill={evening ? '#51568f' : '#a2c5e6'}>
        {[
          [72, 259, 54],
          [128, 209, 40],
          [170, 251, 47],
          [222, 267, 38],
          [511, 203, 81],
          [600, 180, 46],
          [659, 122, 54],
          [717, 179, 69],
        ].map(([x, y, w]) => (
          <g key={x}>
            <rect x={x + 8} y={y - 7} width={w / 2} height="10" />
            <rect x={x} y={y} width={w} height={420 - y} />
            <rect x={x} y={y} width={w} height={420 - y} fill={ref('windows')} />
          </g>
        ))}
      </g>
      <image href={evening ? '/soudha-sunset.webp' : '/soudha.webp'} x="76" y="64" width="575" height="380" />
      <path
        fill={evening ? '#282858' : '#4164aa'}
        d="M38 406l72-47 176 30 134-12 122-10 158-44 100-13v124H38Z"
      />
      <g fill={evening ? '#323660' : '#436299'}>
        <path d="M500 347v61h17v-66m94-36v118h23V301m106-49v179h35V245" />
        <path d="M456 345L800 213v47L456 360Z" />
        <path fill="#e2effc" d="M456 344l344-140v18L456 350Z" />
      </g>
      <g transform="matrix(1 -.41 0 1 0 526)">
        <path d="M488 17V-4q0-34 29-34h297v55Z" fill="#f7fcff" stroke="#173b69" strokeWidth="3" />
        <path d="M490-4q0-26 24-29v29Z" fill="#13305c" />
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={'translate(' + (520 + i * 31) + ' 0)'}>
            <rect y="-30" width="25" height="24" rx="3" fill={evening ? '#faa659' : '#153659'} />
            <path d="M1-8l12-21h6L6-8Z" fill={evening ? '#fee092' : '#5688ad'} />
          </g>
        ))}
        <path stroke="#8b43a3" strokeWidth="7" d="M489 5h320" />
        <path stroke="#153659" strokeWidth="3" d="M578-37v54m93-54v54m93-54v54" />
      </g>
      {trees.map(([x, y, k]) => (
        <use key={x} href={'#' + id + 'tree'} transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'} />
      ))}
      <path
        fill="#17365f"
        d="M0 433q8-28 45-25q20-23 46-7q32-31 72 0q23-35 58-4q17-22 40-11q24-12 52 15l169-2q22-25 52-12q9-21 40-14q10-19 33-1q19-16 43 4q49-25 75-11q42-22 75 0v85H0Z"
      />
      <path fill={evening ? '#21264f' : '#354f7d'} d="M0 424h800v36H0Z" />
      <path d="M0 426h800" stroke="#f6e3b6" strokeWidth="4" />
      <path d="M0 447h800" stroke="#b4d4f1" strokeWidth="3" strokeDasharray="54 47" />
      <g transform="translate(250 329) scale(1.06)" stroke="#132c4b" strokeWidth="3" strokeLinejoin="round">
        {evening && <path fill={ref('headlamp')} stroke="none" d="M136 64l112-16v55L136 71Z" />}
        <ellipse cx="73" cy="103" rx="88" ry="5" fill="#162c4e" stroke="none" />
        <path d="M9 83V17Q9 3 23 3h69q8 0 15 10l18 44 15 11v17H9Z" fill="#ffbe1f" />
        <path d="M8 24h101l13 32H10Z" fill="#162c4e" />
        <path
          d="M21 28h30v24H21zm41 0h20v24H62zm35 0h10l10 24H97Z"
          fill={evening ? '#ffe9ac' : '#ade1f5'}
          stroke="none"
        />
        <path d="M9 56h48v24h35V56h32l8 19-16 13H9Z" fill="#11966e" />
        <path d="M10 66h40m49 0h22" stroke="#fce65b" />
        <path d="M128 64h8v7h-8Z" fill="white" />
        <path d="M5 82h50v7H5Z" fill="#153659" />
        {[31, 127].map((x) => (
          <g key={x}>
            <circle cx={x} cy="89" r="14" fill="#142440" />
            <circle cx={x} cy="89" r="6" fill="#dae3ec" />
          </g>
        ))}
        <path d="M111 84q19-24 36 0Z" fill="#14a377" />
        <path stroke="#fff2af" strokeWidth="3" strokeLinecap="round" d="M20 12h60" />
      </g>
    </svg>
  )
}
