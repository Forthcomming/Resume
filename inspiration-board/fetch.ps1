$ErrorActionPreference = "Continue"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
$out = "E:\graduateschool\resume\inspiration-board\img"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$refs = @(
  @{ id="a01"; url="https://www.awwwards.com/sites/dayos"; dir="A" },
  @{ id="a02"; url="https://contra.com/p/MkXAMob6-dayflow-brand-and-product-design"; dir="A" },
  @{ id="a03"; url="https://dribbble.com/shots/24475271-Kindley-Resume-Builder-Dashboard"; dir="A" },
  @{ id="a04"; url="https://dribbble.com/shots/25575403-Resumate-AI-Powered-Resumes-UI-Design-Desktop-UI"; dir="A" },
  @{ id="a05"; url="https://www.awwwards.com/inspiration/professional-cv-resume-builder-enhancv"; dir="A" },
  @{ id="b01"; url="https://www.awwwards.com/sites/micro"; dir="B" },
  @{ id="b02"; url="https://linear.app"; dir="B" },
  @{ id="b03"; url="https://dribbble.com/shots/26355841-ResuMate-AI-Powered-Resume-Builder-UI"; dir="B" },
  @{ id="c01"; url="https://www.awwwards.com/sites/resumemaker-online"; dir="C" },
  @{ id="c02"; url="https://www.awwwards.com/sites/superlist"; dir="C" },
  @{ id="x01"; url="https://dribbble.com/shots/16775211-Aksel-Mobile-CV-Maker"; dir="X" }
)

foreach ($r in $refs) {
  try {
    $html = (Invoke-WebRequest -Uri $r.url -UserAgent $ua -TimeoutSec 20 -UseBasicParsing).Content
    $m = [regex]::Match($html, '<meta[^>]+property=["'']og:image["''][^>]+content=["'']([^"'']+)["'']')
    if (-not $m.Success) { $m = [regex]::Match($html, '<meta[^>]+content=["'']([^"'']+)["''][^>]+property=["'']og:image["'']') }
    if ($m.Success) {
      $img = $m.Groups[1].Value -replace '&amp;','&'
      $ext = ".jpg"
      if ($img -match "\.png") { $ext = ".png" }
      $file = "$out\$($r.id)$ext"
      Invoke-WebRequest -Uri $img -UserAgent $ua -TimeoutSec 30 -OutFile $file -UseBasicParsing
      $size = (Get-Item $file).Length
      Write-Output "$($r.id) OK $size"
    } else {
      Write-Output "$($r.id) NOOG"
    }
  } catch {
    $msg = $_.Exception.Message
    if ($msg.Length -gt 80) { $msg = $msg.Substring(0,80) }
    Write-Output "$($r.id) FAIL $msg"
  }
}
