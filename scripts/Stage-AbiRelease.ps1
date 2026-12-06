param(
 [Parameter(Mandatory)][string]$SdkPath,
 [string]$BuildDirectory='app/build/outputs/apk/release',
 [Parameter(Mandatory)][string]$OutputDirectory
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$tools=Join-Path $SdkPath 'build-tools/36.0.0'
$meta=Get-Content (Join-Path $BuildDirectory 'output-metadata.json') -Raw|ConvertFrom-Json
$abis=@('arm64-v8a','armeabi-v7a','x86','x86_64')
if($meta.applicationId -ne 'com.magdi.iptv' -or $meta.elements.Count -ne 5){throw 'Expected universal and four ABI APKs'}
New-Item -ItemType Directory -Force $OutputDirectory | Out-Null
$seen=@();$results=@();$code=$meta.elements[0].versionCode;$version=$meta.elements[0].versionName
foreach($e in $meta.elements){
 $abi=if($e.filters.Count -eq 0){'universal'}else{$e.filters[0].value}
 if($abi -ne 'universal' -and $abi -notin $abis){throw 'Unexpected ABI'}
 if($abi -in $seen -or $e.versionCode -ne $code -or $e.versionName -ne $version){throw 'Inconsistent artifact metadata'};$seen+=$abi
 $apk=Join-Path $BuildDirectory $e.outputFile
 $report=& (Join-Path $tools 'apksigner.bat') verify --print-certs $apk
 if($LASTEXITCODE -ne 0 -or $report -notcontains 'Signer #1 certificate SHA-256 digest: 6d9d30d8f427a6cfc0241831d1e324e684fe2aefda72925c89ef872bf3a5ab65'){throw 'Wrong signature'}
 $badging=& (Join-Path $tools 'aapt.exe') dump badging $apk
 if($LASTEXITCODE -ne 0 -or $badging[0] -notmatch "name='com\.magdi\.iptv' versionCode='$code' versionName='$version'" -or $badging -notcontains "sdkVersion:'30'"){throw 'Wrong package/version/minimum SDK'}
 $zip=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $apk))
 try{
  if($zip.GetEntry('assets/initial-account.json')){throw 'Private account seed found'}
  $actual=@($zip.Entries|Where-Object {$_.FullName -match '^lib/[^/]+/.+\.so$'}|ForEach-Object {$_.FullName.Split('/')[1]}|Sort-Object -Unique)
  $expected=if($abi -eq 'universal'){$abis}else{@($abi)}
  if(Compare-Object $actual $expected){throw 'Unexpected native ABI contents'}
  foreach($a in $expected){if(!$zip.GetEntry("lib/$a/libvlc.so")){throw 'AVI library missing'}}
 }finally{$zip.Dispose()}
 $name=if($abi -eq 'universal'){'MM-IPTV.apk'}else{"MM-IPTV-$abi.apk"}
 $destination=Join-Path $OutputDirectory $name;Copy-Item -LiteralPath $apk -Destination $destination -Force
 $results+=@{name=$name;abi=$abi;versionName=$version;versionCode=$code;bytes=(Get-Item $destination).Length;sha256=(Get-FileHash $destination -Algorithm SHA256).Hash.ToLowerInvariant()}
}
$results|ConvertTo-Json|Set-Content (Join-Path $OutputDirectory 'verification.json')
$results|ConvertTo-Json
