<#
.SYNOPSIS
  Generates a side-by-side A/B contact sheet (Raw vs Baked Shared Grade) for all chapters in footage.json.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\scripts\make-ab-contact-sheet.ps1 -Slug robo-wars -RawDir "$env:USERPROFILE\Downloads\robowars-raw"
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

$sheetDir = Join-Path $RawDir "sheets"
$tmpDir   = Join-Path $RawDir "_ab_tmp_$Slug"
New-Item -ItemType Directory -Path $sheetDir, $tmpDir -Force | Out-Null

function Parse-TimestampSeconds([string]$ts) {
  $parts = $ts.Split(":")
  if ($parts.Length -eq 3) {
    return ([double]$parts[0] * 3600) + ([double]$parts[1] * 60) + [double]$parts[2]
  }
  return [double]$ts
}

$rowImgs = @()
$idx = 0
foreach ($ch in $cfg.chapters) {
  $clipPath = Join-Path $RawDir $ch.sourceClip
  if (-not (Test-Path $clipPath)) {
    throw "Missing raw clip: $clipPath"
  }
  $inSec = Parse-TimestampSeconds $ch.in
  $outSec = Parse-TimestampSeconds $ch.out
  $midSec = [math]::Round(($inSec + $outSec) * 0.5, 2)
  $tweak = if ($ch.gradeTweak) { "$($ch.gradeTweak)," } else { "" }
  $label = "$($ch.number) $($ch.name)".Replace(":", "\:").Replace("'", "")

  $rowOut = Join-Path $tmpDir ("row_{0:00}.jpg" -f $idx)
  $fc = @(
    "[0:v]scale=640:360:force_original_aspect_ratio=increase,crop=640:360,setsar=1,split=2[raw][pre]",
    "[raw]drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='A RAW | ${label}':x=12:y=12:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=5[left]",
    "[pre]${tweak}${sharedGrade},drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='B GRADED | ${label}':x=12:y=12:fontsize=18:fontcolor=#E8B35A:box=1:boxcolor=black@0.75:boxborderw=5[right]",
    "[left][right]hstack=inputs=2[row]"
  ) -join ";"

  & ffmpeg -y -hide_banner -loglevel error -ss ("{0:0.##}" -f $midSec) -i $clipPath `
    -frames:v 1 -filter_complex $fc -map "[row]" -q:v 2 $rowOut
  $rowImgs += $rowOut
  $idx++
}

$inArgs = @()
foreach ($r in $rowImgs) { $inArgs += @("-i", $r) }
$outSheet = Join-Path $sheetDir "ab_grade_compare_${Slug}.jpg"
& ffmpeg -y -hide_banner -loglevel error @inArgs -filter_complex "vstack=inputs=$($rowImgs.Count)" -q:v 2 $outSheet

Remove-Item $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
Write-Host "Saved A/B grade comparison contact sheet: $outSheet"
Start-Process $outSheet
