from pathlib import Path
import subprocess

import imageio_ffmpeg


ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT / 'promo'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FONT_BOLD = r'C\:/Windows/Fonts/segoeuib.ttf'
FONT_REGULAR = r'C\:/Windows/Fonts/segoeui.ttf'
W, H, FPS = 1920, 1080, 30


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-4000:] or f'Command failed: {args[0]}')


def drawtext(text, x, y, size, color='0xFFFFFF', bold=True, line_spacing=10):
    font = FONT_BOLD if bold else FONT_REGULAR
    escaped = text.replace('\\', r'\\').replace("'", r"\'").replace(':', r'\:').replace('%', r'\%')
    return (
        f"drawtext=fontfile='{font}':text='{escaped}':x={x}:y={y}:fontsize={size}:"
        f'fontcolor={color}:line_spacing={line_spacing}:shadowcolor=0x0B1026@0.22:shadowx=1:shadowy=2'
    )


def compose_scene(name, background, image_path, image_filters, image_overlay, text_filters, pre_filters=()):
    base_filters = [f'drawbox=x=0:y=0:w={W}:h=12:color=0x3047CA:t=fill', *pre_filters]
    graph = [
        f"[0:v]{','.join(base_filters)}[bg]",
        f'[1:v]{image_filters}[asset]',
        f'[bg][asset]overlay={image_overlay}[placed]',
    ]
    previous = 'placed'
    for index, text_filter in enumerate(text_filters, 1):
        label = f't{index}'
        graph.append(f'[{previous}]{text_filter}[{label}]')
        previous = label
    target = OUTPUT_DIR / f'{name}.png'
    run([
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'lavfi', '-i', f'color=c={background}:s={W}x{H}:r={FPS}:d=1',
        '-i', str(image_path),
        '-filter_complex', ';'.join(graph),
        '-map', f'[{previous}]', '-frames:v', '1', str(target),
    ])
    return target


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    desktop = ROOT / 'desktop.png'
    mobile = ROOT / 'mobile.png'
    logo = ROOT / 'NammaFix-logo.png'

    scene1_text = [
        drawtext('BENGALURU  /  CIVIC FOLLOW-THROUGH', 120, 205, 23, '0xFFD454'),
        drawtext('Make local', 120, 300, 68),
        drawtext('issues visible.', 120, 390, 68),
        drawtext('One place to report and follow', 124, 545, 27, '0xE4E8FA', bold=False),
        drawtext('the next step.', 124, 585, 27, '0xE4E8FA', bold=False),
        'drawbox=x=120:y=690:w=420:h=4:color=0xFFD454:t=fill',
        drawtext('NAMMAFIX  ·  BUILT FOR BENGALURU', 120, 730, 21, '0xC7D0F2'),
    ]
    scene1 = compose_scene(
        'scene-01', '0x111A3A', desktop,
        'scale=1100:566:flags=lanczos,format=rgba',
        'x=738:y=248',
        scene1_text,
        ['drawbox=x=728:y=238:w=1120:h=586:color=0x05091D@0.55:t=fill'],
    )

    scene2_text = [
        drawtext('FROM FIRST REPORT TO FOLLOW-UP', 120, 180, 23, '0xFFD454'),
        drawtext('Report.', 120, 260, 77),
        drawtext('Track.', 120, 360, 77),
        drawtext('Confirm.', 120, 460, 77),
        drawtext('Every update, in one clear view.', 124, 665, 29, '0xE4E8FA', bold=False),
        'drawbox=x=120:y=750:w=600:h=4:color=0xFFD454:t=fill',
        drawtext('SEE WHAT HAPPENS NEXT.', 120, 785, 22, '0xC7D0F2'),
    ]
    scene2 = compose_scene(
        'scene-02', '0x111A3A', mobile,
        'scale=360:964:flags=lanczos,format=rgba',
        'x=1300:y=54',
        scene2_text,
        ['drawbox=x=1288:y=42:w=384:h=988:color=0x05091D@0.55:t=fill'],
    )

    scene3_text = [
        drawtext('OUR CITY. OUR FIX.', '(w-text_w)/2', 570, 61, '0x141D3E'),
        drawtext('What should we fix next?', '(w-text_w)/2', 690, 32, '0x3047CA', bold=False),
        'drawbox=x=540:y=820:w=840:h=2:color=0xD7DDED:t=fill',
        drawtext('REPORT   /   TRACK   /   CONFIRM', '(w-text_w)/2', 855, 22, '0x5F6A86'),
    ]
    scene3 = compose_scene(
        'scene-03', '0xF5F5F1', logo,
        'scale=850:-1:flags=lanczos,format=rgba',
        'x=535:y=340',
        [
            'drawbox=x=120:y=122:w=1680:h=2:color=0xD7DDED:t=fill',
            *scene3_text,
        ],
    )

    output = OUTPUT_DIR / 'nammafix-x-teaser.mp4'
    scenes = [scene1, scene2, scene3]
    work_dir = OUTPUT_DIR / 'render-work'
    work_dir.mkdir(exist_ok=True)
    encoded = []
    for index, scene in enumerate(scenes, 1):
        clip = work_dir / f'scene-{index}.mp4'
        run([
            FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
            '-loop', '1', '-framerate', str(FPS), '-i', str(scene),
            '-vf', "zoompan=z='min(zoom+0.00012,1.035)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,format=yuv420p,fade=t=in:st=0:d=0.25,fade=t=out:st=3.75:d=0.25",
            '-t', '4', '-r', str(FPS), '-an', '-c:v', 'libx264', '-crf', '19',
            '-preset', 'medium', '-pix_fmt', 'yuv420p', str(clip),
        ])
        encoded.append(clip)

    graph = '[0:v][1:v][2:v]concat=n=3:v=1:a=0,format=yuv420p[out]'
    run([
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-i', str(encoded[0]), '-i', str(encoded[1]), '-i', str(encoded[2]),
        '-filter_complex', graph, '-map', '[out]', '-an', '-r', str(FPS),
        '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-crf', '19',
        '-preset', 'medium', '-movflags', '+faststart', '-pix_fmt', 'yuv420p', str(output),
    ])

    cover = OUTPUT_DIR / 'nammafix-x-teaser-cover.jpg'
    run([
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-ss', '9.5', '-i', str(output),
        '-frames:v', '1', '-q:v', '2', str(cover),
    ])
    storyboard = OUTPUT_DIR / 'nammafix-x-teaser-storyboard.jpg'
    run([
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(output),
        '-filter_complex', "[0:v]select='eq(n,45)+eq(n,165)+eq(n,285)',scale=640:360,tile=3x1[out]",
        '-map', '[out]', '-frames:v', '1', '-q:v', '2', str(storyboard),
    ])
    print(output)


if __name__ == '__main__':
    main()
