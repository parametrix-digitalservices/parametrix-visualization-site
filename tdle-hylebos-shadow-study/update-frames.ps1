# Rebuilds frames.js from the images in
#   frames\<view>\<day>\<condition>\              and, for growth stages,
#   frames\<view>\<day>\<stage>\<condition>\      (stage = 10-year, 20-year, 50-year; see growth in config.js)
#
# Run it from this folder after adding, replacing, renaming or deleting frames:
#   powershell -ExecutionPolicy Bypass -File .\update-frames.ps1
#
# The page reads each frame's time from its file name, so nothing else needs listing.
# Each run also stamps a new version, so browsers fetch replaced frames instead of showing old copies.

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$framesDir = Join-Path $here 'frames'
$webExts = @('.jpg', '.jpeg', '.png', '.webp')
$out = Join-Path $here 'frames.js'
$script:total = 0

function Quote([string]$s) { '"' + ($s -replace '\\', '\\' -replace '"', '\"') + '"' }

# One condition folder (no-rail or with-rail): returns its line for frames.js
function Get-ConditionBlock([IO.DirectoryInfo]$cond, [string]$where, [string]$indent) {
    $files = @(Get-ChildItem -Path $cond.FullName -File |
        Where-Object { $webExts -contains $_.Extension.ToLower() } |
        Sort-Object Name)
    $others = @(Get-ChildItem -Path $cond.FullName -File |
        Where-Object { $webExts -notcontains $_.Extension.ToLower() -and $_.Name -ne '.gitkeep' })
    foreach ($o in $others) { Write-Warning "$where\$($o.Name) skipped: browsers can't show $($o.Extension) files. Save it as .jpg." }
    foreach ($f in $files) {
        if ($f.Length -gt 3MB) { Write-Warning ("{0}\{1} is {2:N1} MB. About 2560 px wide at JPG quality 85 keeps frames near 1 MB." -f $where, $f.Name, ($f.Length / 1MB)) }
    }
    $names = ($files | ForEach-Object { Quote $_.Name }) -join ', '
    $script:total += $files.Count
    Write-Host ("{0,-48} {1,3} frames" -f $where, $files.Count)
    return "$indent$(Quote $cond.Name): [$names]"
}

$viewBlocks = @()
foreach ($view in Get-ChildItem -Path $framesDir -Directory | Sort-Object Name) {
    $dayBlocks = @()
    foreach ($day in Get-ChildItem -Path $view.FullName -Directory | Sort-Object Name) {
        $parts = @()
        foreach ($sub in Get-ChildItem -Path $day.FullName -Directory | Sort-Object Name) {
            $inner = @(Get-ChildItem -Path $sub.FullName -Directory | Sort-Object Name)
            if ($inner.Count -gt 0) {
                # a growth stage folder holding its own no-rail / with-rail folders
                $condBlocks = @()
                foreach ($cond in $inner) {
                    $condBlocks += Get-ConditionBlock $cond "$($view.Name)\$($day.Name)\$($sub.Name)\$($cond.Name)" '        '
                }
                $parts += "      $(Quote $sub.Name): {`n" + ($condBlocks -join ",`n") + "`n      }"
            } else {
                $parts += Get-ConditionBlock $sub "$($view.Name)\$($day.Name)\$($sub.Name)" '      '
            }
        }
        $dayBlocks += "    $(Quote $day.Name): {`n" + ($parts -join ",`n") + "`n    }"
    }
    $viewBlocks += "  $(Quote $view.Name): {`n" + ($dayBlocks -join ",`n") + "`n  }"
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$js = @"
/* Frame list, made by update-frames.ps1. Rebuild it after adding, replacing or renaming frames.
   Each list holds file names inside frames/<view>/<day>/<condition>/, or frames/<view>/<day>/<stage>/<condition>/
   for a growth stage. The time is read from the file name.
   An entry can also be { "file": "name.jpg", "time": "14:00" } to set the time by hand.
   The version changes on every rebuild so browsers fetch replaced frames instead of showing old copies. */
window.SHADOW_FRAMES_VERSION = "$stamp";
window.SHADOW_FRAMES = {
$($viewBlocks -join ",`n")
};
"@

[IO.File]::WriteAllText($out, $js.Replace("`r`n", "`n") + "`n", (New-Object Text.UTF8Encoding $false))
Write-Host "Wrote frames.js ($($script:total) frames). Commit and push to publish."
