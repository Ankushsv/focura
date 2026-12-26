$wsh = New-Object -ComObject WScript.Shell
$focuraRoot = "C:\Focura"
$electronExe = Join-Path $focuraRoot "node_modules\electron\dist\electron.exe"

# 1. Desktop Shortcut
$desktopPath = [System.Environment]::GetFolderPath('Desktop')
if (-not (Test-Path $desktopPath)) {
  $desktopPath = "C:\Users\ankus\OneDrive\Desktop"
}
$desktopLink = Join-Path $desktopPath "Focura.lnk"

$sc = $wsh.CreateShortcut($desktopLink)
$sc.TargetPath = $electronExe
$sc.Arguments = "`"$focuraRoot`""
$sc.WorkingDirectory = $focuraRoot
$iconPath = Join-Path $focuraRoot "electron\icon.ico"
$sc.IconLocation = if (Test-Path $iconPath) { "$iconPath,0" } else { "$electronExe,0" }
$sc.Description = "Focura - ADHD Focus Ecosystem"
$sc.Save()

# 2. Start Menu Shortcut
$startMenuPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
$startMenuLink = Join-Path $startMenuPath "Focura.lnk"

$sc2 = $wsh.CreateShortcut($startMenuLink)
$sc2.TargetPath = $electronExe
$sc2.Arguments = "`"$focuraRoot`""
$sc2.WorkingDirectory = $focuraRoot
$sc2.IconLocation = if (Test-Path $iconPath) { "$iconPath,0" } else { "$electronExe,0" }
$sc2.Description = "Focura - ADHD Focus Ecosystem"
$sc2.Save()

Write-Output "Successfully updated Focura shortcuts:"
Write-Output "  - Desktop: $desktopLink"
Write-Output "  - Start Menu: $startMenuLink"
