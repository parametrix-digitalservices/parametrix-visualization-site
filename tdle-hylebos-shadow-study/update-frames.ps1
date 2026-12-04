# Rebuilds frames.js from the images in frames\<day>\<condition>\
#
# Run it from this folder after adding, renaming or deleting frames:
#   powershell -ExecutionPolicy Bypass -File .\update-frames.ps1
#
# The page reads each frame's time from its file name, so nothing else needs listing.

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$framesDir = Join-Path $here 'frames'
$webExts = @('.jpg', '.jpeg', '.png', '.webp')
$out = Join-Path $here 'frames.js'

function Quote([string]$s) { '"' + ($s -replace '\\', '\\' -replace '"', '\"') + '"' }

$dayBlocks = @()
$total = 0
foreach ($day in Get-ChildItem -Path $framesDir -Directory | Sort-Object Name) {
    $condBlocks = @()
    foreach ($cond in Get-ChildItem -Path $day.FullName -Directory | Sort-Object Name) {
        $files = Get-ChildItem -Path $cond.FullName -File |
            Where-Object { $webExts -contains $_.Extension.ToLower() } |
            Sort-Object Name
        $others = Get-ChildItem -Path $cond.FullName -File |
            Where-Object { $webExts -notcontains $_.Extension.ToLower() -and $_.Name -ne '.gitkeep' }
        foreach ($o in $others) { Write-Warning "$($day.Name)\$($cond.Name)\$($o.Name) skipped: browsers can't show $($o.Extension) files. Save it as .jpg." }
        foreach ($f in $files) {
            if ($f.Length -gt 3MB) { Write-Warning ("{0}\{1}\{2} is {3:N1} MB. About 2560 px wide at JPG quality 85 keeps frames under 1 MB." -f $day.Name, $cond.Name, $f.Name, ($f.Length / 1MB)) }
        }
        $names = ($files | ForEach-Object { Quote $_.Name }) -join ', '
        $condBlocks += "    $(Quote $cond.Name): [$names]"
        $total += $files.Count
        Write-Host ("{0,-18} {1,-10} {2,3} frames" -f $day.Name, $cond.Name, $files.Count)
    }
    $dayBlocks += "  $(Quote $day.Name): {`n" + ($condBlocks -join ",`n") + "`n  }"
}

$js = @"
/* Frame list, made by update-frames.ps1. Rebuild it after adding or renaming frames.
   Each list holds file names inside frames/<day>/<condition>/. The time is read from the file name.
   An entry can also be { "file": "name.jpg", "time": "14:00" } to set the time by hand. */
window.SHADOW_FRAMES = {
$($dayBlocks -join ",`n")
};
"@

[IO.File]::WriteAllText($out, $js.Replace("`r`n", "`n") + "`n", (New-Object Text.UTF8Encoding $false))
Write-Host "Wrote frames.js ($total frames). Commit and push to publish."
