Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Focura"
WshShell.Run """C:\Focura\node_modules\electron\dist\electron.exe"" ""C:\Focura""", 0, False
Set WshShell = Nothing
