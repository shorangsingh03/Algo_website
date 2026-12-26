<#
.SYNOPSIS
  Renders the full 9-shot continuous peak-cinematic Robo Wars preview video (1080p 24fps + BGM)
  plus a 3x3 storyboard image so you can review the entire edit BEFORE exporting to the website.
#>
param(
  [string]$Slug = "robo-wars",
  [string]$RawDir = "$env:USERPROFILE\Downloads\robowars-raw"
)

$ErrorActionPreference = "Stop"

$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$manifestPath = Join-Path $repoDir "public\portals\$Slug\footage.json"
$bgmPath = Join-Path $repoDir "public\portals\$Slug\bgm.mp3"

if (-not (Test-Path $manifestPath)) { throw "Manifest not found: $manifestPath" }

$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$sharedGrade = $cfg.sharedGrade.ffmpegFilter
$fps = 24

function Parse-Ts([string]$ts) {
  $p = $ts.Split(":")
  if ($p.Length -eq 3) { return ([double]$p[0] * 3600) + ([double]$p[1] * 60) + [double]$p[2] }
  return [double]$ts
}

$inputArgs = @()
$filters = @()
$durations = @()
$i = 0

foreach ($ch in $cfg.chapters) {
  $clipPath = Join-Path $RawDir $ch.sourceClip
  if (-not (Test-Path $clipPath)) {
    throw "Missing raw clip for $($ch.name): $clipPath"
  }

  $inSec = Parse-Ts $ch.in
  $outSec = Parse-Ts $ch.out
  $dur = [math]::Max(0.8, [math]::Round($outSec - $inSec, 3))
  $durations += $dur

  $preSeek = [math]::Max(0, $inSec - 3.0)
  $trimStart = [math]::Round($inSec - $preSeek, 3)
  $readDur = [math]::Round($trimStart + $dur + 1.5, 3)

  $inputArgs += @("-ss", ("{0:0.###}" -f $preSeek), "-t", ("{0:0.###}" -f $readDur), "-i", $clipPath)

  $tweak = if ($ch.gradeTweak) { ",$($ch.gradeTweak)" } else { "" }
  $filters += "[${i}:v]trim=start=${trimStart}:duration=${dur},setpts=PTS-STARTPTS,fps=${fps},scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1${tweak},format=yuv420p,settb=AVTB[c${i}]"
  $i++
}

$prev = "[c0]"
$acc = $durations[0]
for ($k = 1; $k -lt $cfg.chapters.Count; $k++) {
  $prevCh = $cfg.chapters[$k - 1]
  $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none") { $prevCh.xfade } else { "fadeblack" }
  $xfDur = if ($prevCh.xfadeDuration -and [double]$prevCh.xfadeDuration -gt 0) { [double]$prevCh.xfadeDuration } else { 0.3 }
  $offset = [math]::Round($acc - $xfDur, 3)
  $outLbl = if ($k -eq $cfg.chapters.Count - 1) { "[merged]" } else { "[x${k}]" }
  $filters += "${prev}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLbl}"
  $prev = $outLbl
  $acc = $offset + $durations[$k]
}

$fadeOutStart = [math]::Max(0, [math]::Round($acc - 0.85, 3))
# Subtle unified cinema grade + soft edge vignette + clean fade in/out
$filters += "[merged]${sharedGrade},vignette=PI/5,fade=t=in:st=0:d=0.45,fade=t=out:st=${fadeOutStart}:d=0.85[outv]"

$fc = $filters -join ";"
$outVideo = Join-Path $RawDir "robowars_cinema_preview.mp4"

Write-Host "Rendering FULL 1080p 24fps continuous cinema edit (~${acc}s, 9 matched shots)..."
if (Test-Path $bgmPath) {
  $audioFadeStart = [math]::Max(0, [math]::Round($acc - 1.4, 2))
  $audioIdx = $i
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs -stream_loop -1 -i $bgmPath `
    -filter_complex $fc -map "[outv]" -map "${audioIdx}:a:0" `
    -af "volume=0.72,afade=t=in:st=0:d=0.6,afade=t=out:st=${audioFadeStart}:d=1.35,alimiter=limit=0.88" `
    -t ("{0:0.##}" -f $acc) `
    -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest $outVideo
} else {
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs `
    -filter_complex $fc -map "[outv]" -an `
    -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p $outVideo
}

# Also generate a 3x3 storyboard contact sheet of all 9 shots
$sheetDir = Join-Path $RawDir "sheets"
New-Item -ItemType Directory -Path $sheetDir -Force | Out-Null
$outSheet = Join-Path $sheetDir "robowars_cinema_storyboard.jpg"
$interval = [math]::Max(1.0, [math]::Round($acc / 9.0, 2))
& ffmpeg -y -hide_banner -loglevel error -i $outVideo `
  -vf "fps=1/${interval},scale=426:240,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':text='%{pts\:hms}':x=10:y=10:fontsize=16:fontcolor=#E8B35A:box=1:boxcolor=black@0.75:boxborderw=4,tile=3x3:padding=6:margin=6" `
  -frames:v 1 -q:v 2 $outSheet

Write-Host "Done!"
Write-Host "  Video     : $outVideo"
Write-Host "  Storyboard: $outSheet"
Start-Process $outVideo
