param(
  [string]$ProjectRoot = "C:\Projetos\AprovadosQuestoes"
)

$startupDir = [Environment]::GetFolderPath("Startup")
$launcherPath = Join-Path $startupDir "AprovadosQuestoes-Backup.cmd"

if (Test-Path -LiteralPath $launcherPath) {
  Remove-Item -LiteralPath $launcherPath -Force
  Write-Output "Inicializacao automatica do backup removida de $launcherPath"
} else {
  Write-Output "Nenhum atalho de inicializacao automatica foi encontrado em $launcherPath"
}
