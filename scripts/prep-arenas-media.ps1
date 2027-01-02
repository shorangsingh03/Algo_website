<#
.SYNOPSIS
  Organizes already-downloaded Line Follower, Robo Soccer, and Robo Race (F1) videos
  and audio from Downloads into Downloads\arenas-raw\, masters BGM tracks, and generates
  timestamped 6x6 contact sheets for exact frame selection.
#>
$ErrorActionPreference = "Stop"

$dlDir    = "$env:USERPROFILE\Downloads"
$rawDir   = "$dlDir\arenas-raw"
$sheetDir = "$rawDir\sheets"
$repoDir  = "$dlDir\Technical projects\algorhythm-raw-assets\old-site-repo"
$lfPub    = "$repoDir\public\portals\line-follower"
$rsPub    = "$repoDir\public\portals\robo-soccer"
$rrPub    = "$repoDir\public\portals\robo-race"

New-Item -ItemType Directory -Path $rawDir, $sheetDir, $lfPub, $rsPub, $rrPub -Force | Out-Null

function Find-Download([string[]]$patterns, [string[]]$exts) {
  foreach ($pat in $patterns) {
    $hit = Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
      ($_.Name -like $pat -or $_.BaseName -like $pat) -and
      ($exts -contains $_.Extension.ToLower())
    } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($hit) { return $hit }
  }
  return $null
}

$vidExts = @(".mp4", ".webm", ".mkv", ".mov")
$audExts = @(".mp3", ".m4a", ".webm", ".wav", ".opus", ".aac")

# 1. Map already-downloaded video files
$videoMap = @(
  @{ Tag = "LF01"; Dest = "lf_01_tron_cycle";    Patterns = @("videoplayback (4)*", "*Light Cycle*", "*Tron*"); },
  @{ Tag = "RR01"; Dest = "rr_01_f1_launch";     Patterns = @("*F1 2026*New Season*", "*Sj58i-U0o5A*"); },
  @{ Tag = "RR02"; Dest = "rr_02_f1_trailer";    Patterns = @("*F1 Official Trailer*", "*69ffwl-8pCU*"); },
  @{ Tag = "RS01"; Dest = "rs_01_starbase";      Patterns = @("*ekwmvQOgpnY*", "*Rocket-League-Seaso*", "*Season 5*"); },
  @{ Tag = "RS02"; Dest = "rs_02_arena_duel";    Patterns = @("*SgSX3gOrj60*", "*Rocket-League-Official*"); },
  @{ Tag = "RS03"; Dest = "rs_03_stadium_night"; Patterns = @("*UumCHm93pME*", "*Aerial-View-of-Glowi*"); }
)

foreach ($v in $videoMap) {
  $cand = Find-Download $v.Patterns $vidExts
  if (-not $cand) {
    Write-Warning "Could not locate video for $($v.Dest) in $dlDir"
    continue
  }
  $dst = Join-Path $rawDir ($v.Dest + $cand.Extension)
  Copy-Item $cand.FullName $dst -Force

  $durRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $dst).Trim()
  $dur    = if ($durRaw -as [double]) { [double]$durRaw } else { 120.0 }
  $step   = [math]::Max(1.0, [math]::Round($dur / 36.0, 2))
  $outImg = Join-Path $sheetDir ($v.Dest + "_sheet.jpg")

  Write-Host ("[{0}] {1} ({2}s) -> {3} + sheet" -f $v.Tag, $cand.Name, [math]::Round($dur, 1), ($v.Dest + $cand.Extension))
  & ffmpeg -y -hide_banner -loglevel error -i $dst `
    -vf "fps=1/${step},scale=320:180:force_original_aspect_ratio=increase,crop=320:180,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':text='$($v.Tag) %{pts\:hms}':x=6:y=6:fontsize=15:fontcolor=#E8B35A:box=1:boxcolor=black@0.80:boxborderw=4,tile=6x6:padding=4:margin=4" `
    -frames:v 1 -q:v 2 $outImg
}

# 2. Master the 2 already-downloaded BGM files cleanly (-14 LUFS, -1.5 dBTP limiter)
$audioMap = @(
  @{ Name = "Line Follower BGM"; Out = "$lfPub\bgm.mp3"; Patterns = @("*High Impact*", "*Epic No Copyright Trailer*", "*cypqGpxAX_0*"); },
  @{ Name = "Robo Soccer BGM";   Out = "$rsPub\bgm.mp3"; Patterns = @("videoplayback (5)*", "*Final Attack*", "*KoPgUohcs1g*"); }
)

foreach ($a in $audioMap) {
  $cand = Find-Download $a.Patterns $audExts
  if (-not $cand) {
    Write-Warning "Could not locate audio for $($a.Name) in $dlDir"
    continue
  }
  $durRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $cand.FullName).Trim()
  $dur    = if ($durRaw -as [double]) { [double]$durRaw } else { 60.0 }
  $fadeAt = [math]::Max(5.0, [math]::Round($dur - 2.0, 2))
  Write-Host ("Mastering {0}: {1} ({2}s) -> {3}" -f $a.Name, $cand.Name, [math]::Round($dur, 1), $a.Out)
  & ffmpeg -y -hide_banner -loglevel warning -i $cand.FullName `
    -af "highpass=f=32,loudnorm=I=-14:TP=-1.5:LRA=8,afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeAt}:d=1.8,alimiter=limit=0.88" `
    -vn -c:a libmp3lame -b:a 192k $a.Out
}

# Also copy existing ASML studio laser clip from codethon-raw for Line Follower optical sensor beat if present
$asmlSrc = Get-ChildItem "$dlDir\codethon-raw" -Filter "real_01_asml.*" -File -ErrorAction SilentlyContinue | Select-Object -First 1
if ($asmlSrc) {
  Copy-Item $asmlSrc.FullName (Join-Path $rawDir ("lf_02_asml" + $asmlSrc.Extension)) -Force
  Write-Host "[LF02] Reused real_01_asml from codethon-raw for Line Follower sensor bay"
}

Write-Host "`nDone! Opening $sheetDir..."
Start-Process $sheetDir
