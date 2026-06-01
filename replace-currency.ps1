# Script to replace $ with ₹ in frontend files
$files = Get-ChildItem -Path "client\src" -Recurse -Include *.tsx,*.ts -Exclude *.test.tsx,*.test.ts

$count = 0
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $newContent = $content -replace '\$\{', '₹{'
    
    if ($content -ne $newContent) {
        Set-Content -Path $file.FullName -Value $newContent -NoNewline
        $count++
        Write-Host "Updated: $($file.Name)"
    }
}

Write-Host "`nTotal files updated: $count"
