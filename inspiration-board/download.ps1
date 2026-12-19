$ErrorActionPreference = "Continue"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
$out = "E:\graduateschool\resume\inspiration-board\img"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$data = Get-Content "E:\graduateschool\resume\inspiration-board\data.json" -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($item in $data.items) {
  $ext = ".png"
  if ($item.img -match "file/[^.]+\.jpg") { $ext = ".jpg" }
  if ($item.img -match "format=webp") { $ext = ".webp" }
  $file = Join-Path $out ($item.id + $ext)
  if ((Test-Path $file) -and (Get-Item $file).Length -gt 10000) { Write-Output "$($item.id) skip"; continue }
  try {
    Invoke-WebRequest -Uri $item.img -UserAgent $ua -TimeoutSec 30 -OutFile $file -UseBasicParsing
    Write-Output "$($item.id) OK $((Get-Item $file).Length)"
  } catch {
    Write-Output "$($item.id) FAIL"
  }
}
