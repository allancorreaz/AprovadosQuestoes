param(
  [string]$ProjectRoot = "C:\Projetos\AprovadosQuestoes"
)

$scriptPath = Join-Path $ProjectRoot "scripts\backup-project.ps1"
if (-not (Test-Path -LiteralPath $scriptPath)) {
  throw "Script de backup nao encontrado em $scriptPath"
}

$startupDir = [Environment]::GetFolderPath("Startup")
$launcherPath = Join-Path $startupDir "AprovadosQuestoes-Backup.cmd"
$command = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`""
Set-Content -LiteralPath $launcherPath -Value $command -Encoding ASCII
Write-Output "Inicializacao automatica configurada em $launcherPath"
