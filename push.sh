$projectDir = "c:\Users\Wei\新建文件夹\maimai-bingo-files"
Set-Location $projectDir

Write-Host "📤 開始推送到GitHub..." -ForegroundColor Cyan
Write-Host ""

# 添加所有更改
Write-Host "[1/3] 添加所有更改..." -ForegroundColor Yellow
git add .
Write-Host "✓ 完成" -ForegroundColor Green
Write-Host ""

# 提交更改
Write-Host "[2/3] 提交更改..." -ForegroundColor Yellow
git commit -m "Update: Add mobile background image and responsive design"
Write-Host "✓ 完成" -ForegroundColor Green
Write-Host ""

# 推送到GitHub
Write-Host "[3/3] 推送到GitHub..." -ForegroundColor Yellow
git push origin main
Write-Host "✓ 完成" -ForegroundColor Green
Write-Host ""

Write-Host "✅ 推送成功！" -ForegroundColor Cyan
Write-Host "访问: https://github.com/Ziranhuan/maimai-bingo" -ForegroundColor Cyan
