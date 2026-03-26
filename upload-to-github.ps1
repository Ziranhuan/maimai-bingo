# GitHub上传脚本

# 设置工作目录
$projectDir = "c:\Users\Wei\新建文件夹\maimai-bingo-files"
Set-Location $projectDir
Write-Host "工作目录: $(Get-Location)" -ForegroundColor Cyan

# 1. 配置git用户信息
Write-Host "`n[1/6] 配置Git用户信息..." -ForegroundColor Yellow
git config --global user.name "Wei"
git config --global user.email "1224781266@qq.com"
Write-Host "✓ Git配置完成" -ForegroundColor Green

# 2. 初始化git仓库
Write-Host "`n[2/6] 初始化Git仓库..." -ForegroundColor Yellow
git init
Write-Host "✓ Git仓库初始化完成" -ForegroundColor Green

# 3. 添加远程仓库
Write-Host "`n[3/6] 添加GitHub远程仓库..." -ForegroundColor Yellow
git remote add origin https://github.com/Ziranhuan/maimai-bingo.git
Write-Host "✓ 远程仓库已添加" -ForegroundColor Green

# 4. 添加所有文件
Write-Host "`n[4/6] 添加所有文件..." -ForegroundColor Yellow
git add .
Write-Host "✓ 文件已添加" -ForegroundColor Green

# 5. 提交文件
Write-Host "`n[5/6] 提交文件..." -ForegroundColor Yellow
git commit -m "Initial commit: Maimai BINGO game with difficulty configuration"
Write-Host "✓ 文件已提交" -ForegroundColor Green

# 6. 推送到GitHub（需要输入Token或密钥）
Write-Host "`n[6/6] 推送到GitHub..." -ForegroundColor Yellow
git branch -M main
git push -u origin main
Write-Host "✓ 所有文件已推送到GitHub" -ForegroundColor Green

Write-Host "`n✅ 上传完成！" -ForegroundColor Cyan
Write-Host "项目地址: https://github.com/Ziranhuan/maimai-bingo" -ForegroundColor Cyan
Write-Host "可以在GitHub网页上访问并使用你的项目。" -ForegroundColor Cyan
