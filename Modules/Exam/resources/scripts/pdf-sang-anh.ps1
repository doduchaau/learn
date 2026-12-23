# Dựng các trang PDF thành ảnh PNG bằng bộ đọc PDF có sẵn trong Windows 10 trở lên.
param([string]$Pdf, [string]$OutDir, [string]$Pages, [int]$Width = 1400)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$tasks = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$operation = @($tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$action = @($tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Wait-Operation($Async, $Type) {
    $task = $operation.MakeGenericMethod($Type).Invoke($null, @($Async))
    $task.Wait()
    $task.Result
}
$file = Wait-Operation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Pdf)) ([Windows.Storage.StorageFile])
$document = Wait-Operation ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
foreach ($number in $Pages.Split(',')) {
    $page = $document.GetPage([int]$number - 1)
    $memory = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    $options = New-Object Windows.Data.Pdf.PdfPageRenderOptions
    $options.DestinationWidth = $Width
    $action.Invoke($null, @($page.RenderToStreamAsync($memory, $options))).Wait()
    $source = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($memory)
    $target = [IO.File]::Create((Join-Path $OutDir "trang-$number.png"))
    $source.CopyTo($target)
    $target.Close()
    $page.Dispose()
}
