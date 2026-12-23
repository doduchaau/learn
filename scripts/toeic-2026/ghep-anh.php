<?php // ghép các trang PNG thành tờ: php ghep-anh.php <thư mục png> <file ra.png> <số cột> <chiều cao mỗi trang> 1,2,3
[$x,$d,$out,$cols,$h,$list]=$argv;$n=explode(',',$list);$ims=array_map(fn($i)=>imagecreatefrompng("$d/trang-$i.png"),$n);
$w=(int)(imagesx($ims[0])*$h/imagesy($ims[0]));$rows=(int)ceil(count($n)/$cols);$im=imagecreatetruecolor($w*$cols,$h*$rows);
foreach($ims as $i=>$s)imagecopyresampled($im,$s,($i%$cols)*$w,intdiv($i,$cols)*$h,0,0,$w,$h,imagesx($s),imagesy($s));imagepng($im,$out);
