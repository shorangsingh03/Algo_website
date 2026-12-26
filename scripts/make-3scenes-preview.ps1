<#
.SYNOPSIS
  Renders a labeled 3-scene showcase preview video (robowars_3scenes_preview.mp4)
  so you can watch all 3 selected Robo Wars scenes clearly and pick/combine them.
#>
param(
  [string]$Slug = "robo-wars",
  [string]$RawDir = "$env:USERPROFILE\Downloads\robowars-raw"
)

$ErrorActionPreference = "Stop"

$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$manifestPath = Join-Path $repoDir "public\portals\$Slug\footage.json"
$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$sharedGrade = $cfg.sharedGrade.ffmpegFilter
$fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }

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
  if (-not (Test-Path $clipPath)) { throw "Missing raw clip: $clipPath" }

  $inSec = Parse-Ts $ch.in
  $outSec = Parse-Ts $ch.out
  $dur = [math]::Max(0.8, [math]::Round($outSec - $inSec, 3))
  $durations += $dur

  $preSeek = [math]::Max(0, $inSec - 3.0)
  $trimStart = [math]::Round($inSec - $preSeek, 3)
  $readDur = [math]::Round($trimStart + $dur + 1.5, 3)
  $inputArgs += @("-ss", ("{0:0.###}" -f $preSeek), "-t", ("{0:0.###}" -f $readDur), "-i", $clipPath)

  $tweak = if ($ch.gradeTweak) { ",$($ch.gradeTweak)" } else { "" }
  $title = ($ch.name -replace "[:']", "").ToUpper()
  $stamp = "$($ch.in) - $($ch.out)".Replace(":", "\:")

  $draw = "drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':text='${title}':x=36:y=32:fontsize=30:fontcolor=#E8B35A:box=1:boxcolor=black@0.75:boxborderw=10,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='${stamp}':x=36:y=76:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.70:boxborderw=6"

  $filters += "[${i}:v]trim=start=${trimStart}:duration=${dur},setpts=PTS-STARTPTS,fps=${fps},scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1${tweak},${sharedGrade},${draw},format=yuv420p,settb=AVTB[c${i}]"
  $i++
}

$prev = "[c0]"
$acc = $durations[0]
for ($k = 1; $k -lt $cfg.chapters.Count; $k++) {
  $xfDur = 0.35
  $offset = [math]::Round($acc - $xfDur, 3)
  $outLbl = if ($k -eq $cfg.chapters.Count - 1) { "[outv]" } else { "[x${k}]" }
  $filters += "${prev}[c${k}]xfade=transition=fadeblack:duration=${xfDur}:offset=${offset}${outLbl}"
  $prev = $outLbl
  $acc = $offset + $durations[$k]
}

$outVideo = Join-Path $RawDir "robowars_3scenes_preview.mp4"
$fc = $filters -join ";"

Write-Host "Rendering labeled 3-scene preview -> $outVideo (~${acc}s)..."
& ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p $outVideo

Write-Host "Done! Opening $outVideo..."
Start-Process $outVideo
