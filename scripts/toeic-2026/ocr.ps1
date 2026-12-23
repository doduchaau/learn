# Dựng từng trang PDF quét thành PNG và nhận dạng chữ tiếng Anh bằng OCR có sẵn trong Windows.
# Mỗi trang ra hai file: trang-N.png và N.tsv. Dòng đầu của TSV là cỡ ảnh, các dòng sau là: số dòng, x, y, rộng, cao, chữ.
# Trang đã có TSV thì bỏ qua, nên chạy lại được. Chia khoảng trang ra vài cửa sổ để chạy song song.
# Ví dụ: powershell -ExecutionPolicy Bypass -File scripts\toeic-2026\ocr.ps1 -Pdf D:\...\reading.pdf -OutDir D:\...\ocr\reading -From 1 -To 0
param([string]$Pdf,[string]$OutDir,[int]$From,[int]$To,[int]$Width=2000)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$t=[System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1}
$op=@($t|?{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$ac=@($t|?{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'})[0]
function W($a,$ty){$k=$op.MakeGenericMethod($ty).Invoke($null,@($a));$k.Wait();$k.Result}
$f=W ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Pdf)) ([Windows.Storage.StorageFile])
$d=W ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($f)) ([Windows.Data.Pdf.PdfDocument])
$e=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language 'en-US'))
if($To -eq 0 -or $To -gt $d.PageCount){$To=$d.PageCount}
for($n=$From;$n -le $To;$n++){
 $out=Join-Path $OutDir "$n.tsv"; if(Test-Path $out){continue}
 $p=$d.GetPage($n-1);$m=New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
 $o=New-Object Windows.Data.Pdf.PdfPageRenderOptions;$o.DestinationWidth=$Width
 $ac.Invoke($null,@($p.RenderToStreamAsync($m,$o))).Wait()
 $s=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($m);$h=[IO.File]::Create((Join-Path $OutDir "trang-$n.png"));$s.CopyTo($h);$h.Close()
 $m.Seek(0);$dec=W ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($m)) ([Windows.Graphics.Imaging.BitmapDecoder])
 $b=W ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
 $r=W ($e.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
 $rows=New-Object Collections.Generic.List[string];$rows.Add("$($b.PixelWidth)`t$($b.PixelHeight)");$i=0
 foreach($l in $r.Lines){foreach($w in $l.Words){$q=$w.BoundingRect;$rows.Add(("{0}`t{1:0}`t{2:0}`t{3:0}`t{4:0}`t{5}" -f $i,$q.X,$q.Y,$q.Width,$q.Height,$w.Text))};$i++}
 [IO.File]::WriteAllLines($out,$rows)
 $p.Dispose();$m.Dispose()
}
