from pathlib import Path
import subprocess

import imageio_ffmpeg


ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / 'x-images'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FONT = r'C\:/Windows/Fonts/segoeuib.ttf'
REGULAR = r'C\:/Windows/Fonts/segoeui.ttf'
W, H = 1200, 675


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-3500:] or 'FFmpeg image render failed')


def text(value, x, y, size, color='0xFFFFFF', bold=True):
    face = FONT if bold else REGULAR
    escaped = value.replace('\\', r'\\').replace("'", r"\'").replace(':', r'\:').replace('%', r'\%')
    return f"drawtext=fontfile='{face}':text='{escaped}':x={x}:y={y}:fontsize={size}:fontcolor={color}:shadowcolor=0x0B1026@0.16:shadowx=1:shadowy=2"


def render(name, background, assets, base_draws, text_draws):
    graph = [f'[0:v]{",".join(base_draws)}[base]']
    previous = 'base'
    for index, (path, width, x, y) in enumerate(assets, 1):
        asset = f'asset{index}'
        placed = f'placed{index}'
        graph.append(f'[{index}:v]scale={width}:-1:flags=lanczos,format=rgba[{asset}]')
        graph.append(f'[{previous}][{asset}]overlay={x}:{y}:format=auto[{placed}]')
        previous = placed
    for index, draw in enumerate(text_draws, 1):
        label = f'text{index}'
        graph.append(f'[{previous}]{draw}[{label}]')
        previous = label
    command = [
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'lavfi', '-i', f'color=c={background}:s={W}x{H}:r=1:d=1',
    ]
    for path, _, _, _ in assets:
        command.extend(['-i', str(path)])
    command.extend([
        '-filter_complex', ';'.join(graph), '-map', f'[{previous}]',
        '-frames:v', '1', '-update', '1', str(OUT / name),
    ])
    run(command)


def main():
    OUT.mkdir(exist_ok=True)
    logo = ROOT / 'NammaFix-logo.png'
    desktop = ROOT / 'desktop.png'
    mobile = ROOT / 'mobile.png'

    render(
        '01-our-city-our-fix.png', '0xF5F5F1',
        [(logo, 270, 60, 42), (desktop, 650, 500, 128)],
        [
            'drawbox=x=0:y=0:w=1200:h=11:color=0x3047CA:t=fill',
            'drawbox=x=490:y=118:w=670:h=355:color=0xDDE2F1:t=fill',
            'drawbox=x=500:y=128:w=650:h=335:color=0xFFFFFF:t=fill',
            'drawbox=x=60:y=158:w=78:h=6:color=0xFFD454:t=fill',
            'drawbox=x=0:y=560:w=1200:h=115:color=0x111A3A:t=fill',
        ],
        [
            text('Our city.', 60, 210, 62, '0x111A3A'),
            text('Our fix.', 60, 284, 70, '0x3047CA'),
            text('A clearer way to report and follow', 64, 400, 24, '0x39435F', False),
            text('local issues.', 64, 438, 24, '0x39435F', False),
            text('REPORT   /   TRACK   /   CONFIRM', 306, 600, 32, '0xFFFFFF'),
        ],
    )

    render(
        '02-report-track-confirm.png', '0x111A3A',
        [(logo, 220, 72, 47), (mobile, 250, 850, 4)],
        [
            'drawbox=x=0:y=0:w=1200:h=11:color=0x3047CA:t=fill',
            'drawbox=x=62:y=40:w=240:h=60:color=0xF5F5F1:t=fill',
            'drawbox=x=837:y=0:w=276:h=675:color=0x070D24:t=fill',
            'drawbox=x=65:y=142:w=78:h=6:color=0xFFD454:t=fill',
            'drawbox=x=65:y=582:w=660:h=2:color=0x34416D:t=fill',
        ],
        [
            text('Report.', 65, 190, 72),
            text('Track.', 65, 282, 72),
            text('Confirm.', 65, 374, 72),
            text('Follow every update from your phone.', 68, 500, 25, '0xD9E0F4', False),
            text('BUILT FOR BENGALURU', 68, 610, 21, '0xFFD454'),
        ],
    )

    status_boxes = []
    status_text = []
    statuses = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved']
    for index, label in enumerate(statuses):
        x = 50 + index * 225
        status_boxes.extend([
            f'drawbox=x={x}:y=345:w=205:h=132:color=0xFFFFFF:t=fill',
            f'drawbox=x={x}:y=345:w=205:h=132:color=0xD7DDED:t=3',
            f'drawbox=x={x}:y=345:w=205:h=5:color=0x{("3047CA" if index < 4 else "F2B634")}:t=fill',
        ])
        status_text.extend([
            text(f'{index + 1:02d}', x + 18, 370, 20, '0x3047CA'),
            text(label, x + 18, 411, 26, '0x111A3A'),
        ])
        if index < len(statuses) - 1:
            status_text.append(text('›', x + 209, 395, 34, '0x8793B2'))

    render(
        '03-see-the-next-step.png', '0xF5F5F1',
        [(logo, 250, 60, 42)],
        [
            'drawbox=x=0:y=0:w=1200:h=11:color=0x3047CA:t=fill',
            'drawbox=x=60:y=138:w=78:h=6:color=0xFFD454:t=fill',
            *status_boxes,
            'drawbox=x=0:y=590:w=1200:h=85:color=0x111A3A:t=fill',
        ],
        [
            text('Know what happens next.', 60, 172, 55, '0x111A3A'),
            text('Follow an issue from first report through resolution.', 64, 250, 24, '0x485370', False),
            *status_text,
            text('ONE CLEAR JOURNEY. EVERY UPDATE.', 300, 618, 29, '0xFFFFFF'),
        ],
    )

    print('\n'.join(str(OUT / name) for name in [
        '01-our-city-our-fix.png', '02-report-track-confirm.png', '03-see-the-next-step.png',
    ]))


if __name__ == '__main__':
    main()
