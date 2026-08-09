param(
  [string]$ProjectRoot = "C:\Projetos\AprovadosQuestoes",
  [string]$BackupRoot = "C:\Projetos\Backups\AprovadosQuestoes"
)

$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$targetDir = Join-Path $BackupRoot $timestamp
$zipPath = "$targetDir.zip"

New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
New-Item -ItemType Directory -Force -Path $targetDir | Out-Null

$exclude = @(".git", ".wrangler", "dist", "node_modules", "outputs", "work")
Get-ChildItem -LiteralPath $ProjectRoot -Force | Where-Object { $exclude -notcontains $_.Name } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination $targetDir -Recurse -Force
}

if (Test-Path -LiteralPath $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}
Compress-Archive -Path (Join-Path $targetDir "*") -DestinationPath $zipPath -Force

Get-ChildItem -LiteralPath $BackupRoot -Filter "*.zip" | Sort-Object LastWriteTime -Descending | Select-Object -Skip 20 | Remove-Item -Force

Write-Output "Backup criado em $zipPath"
