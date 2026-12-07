'use strict';
const fs=require('fs'), path=require('path');
const root=process.cwd(), apply=process.argv.includes('--apply');
const base='https://duettostore.github.io/duetto/';
const rows=[
['ao-doi-oversize','Áo đôi oversize: thoải mái, năng động và dễ phối đồ','tshirt','Chọn độ rộng','Ưu tiên vai áo rủ vừa phải, thân áo không quá dài so với vóc dáng. Đo một chiếc áo đang mặc thoải mái rồi đối chiếu bảng size thay vì chọn cùng kích cỡ cho cả hai.','Phối đồ năng động','Kết hợp áo rộng với quần jeans thẳng hoặc quần short. Nếu một người thích màu sáng, người còn lại có thể mặc màu tối cùng tông.','cach-chon-size-ao-oversize'],
['ao-doi-in-hinh-theo-yeu-cau','Áo đôi in hình theo yêu cầu – tạo dấu ấn riêng cho hai bạn','tshirt','Chọn hình in','Bắt đầu với một biểu tượng chung, ngày kỷ niệm hoặc chữ viết tắt. Hạn chế chi tiết nhỏ để thiết kế dễ đọc trên nền vải.','Thống nhất bố cục','Thử đặt hình ở ngực hoặc lưng, giữ khoảng trống quanh thiết kế. Chọn màu chữ tương phản với áo và kiểm tra bản xem trước trước khi đặt.','bao-quan-ao-in-hinh'],
['slogan-ao-doi','Ý tưởng slogan áo đôi dễ thương và ý nghĩa cho couple','tshirt','Chọn thông điệp','Một câu ngắn gắn với sở thích chung thường dễ mặc hơn câu dài. Có thể dùng Two Souls, One Vibe hoặc hai vế bổ sung nhau.','Chọn kiểu chữ','Dùng một kiểu chữ rõ ràng, kiểm tra dấu tiếng Việt nếu cần. Phối màu chữ cùng tông trên hai áo để tạo điểm chung mà không cần thiết kế giống hệt.','phoi-do-doi-khong-giong-nhau'],
['chon-size-ao-doi-unisex','Chọn size áo đôi unisex như thế nào để cả hai cùng mặc đẹp?','tshirt','Đo kích thước','Đặt áo đang mặc tốt trên mặt phẳng rồi đo ngang ngực, dài thân và vai. Đối chiếu từng số đo với bảng size sản phẩm.','Chọn theo từng người','Không mặc định hai người phải chọn cùng size. Người thích form gọn có thể ưu tiên độ rộng vừa; người thích oversize nên cân nhắc chiều dài tay và thân.','cach-chon-size-ao-oversize'],
['cach-chon-mau-ao-doi','5 cách chọn màu áo đôi hài hòa với phong cách của hai người','sweater','Ba cách phối trung tính','Cách 1: cùng màu kem. Cách 2: phối kem với charcoal. Cách 3: dùng hai sắc độ xám khác nhau. Những lựa chọn này dễ kết hợp với quần màu trung tính.','Hai cách tạo điểm nhấn','Cách 4: phối mocha với kem. Cách 5: giữ áo khác màu nhưng dùng phụ kiện cùng tông. Thử trang phục dưới ánh sáng tự nhiên trước khi quyết định.','mau-ao-doi-de-phoi'],
['tang-ao-doi-co-y-nghia-gi','Tặng áo đôi có ý nghĩa gì? Gợi ý quà tặng cho người yêu','hoodie','Ý nghĩa món quà','Áo đôi gợi nhắc một sở thích hoặc kỷ niệm chung mà vẫn có thể dùng hàng ngày. Một thiết kế phù hợp gu người nhận có ý nghĩa hơn việc cố chọn mẫu giống nhau.','Chuẩn bị quà','Tìm hiểu size, màu thường mặc và thời tiết nơi người nhận sinh sống. Có thể kèm thiệp viết tay giải thích ý nghĩa họa tiết.','qua-tang-thoi-trang-nguoi-yeu'],
['ao-doi-valentine','Valentine nên tặng gì? Gợi ý áo đôi dành cho các cặp đang yêu','tshirt','Lựa chọn theo dịp','Áo thun là lựa chọn dễ phối khi đi chơi ban ngày; hoodie hoặc sweater phù hợp khi trời mát. Ưu tiên mẫu người nhận có thể tiếp tục mặc sau ngày lễ.','Cá nhân hóa món quà','Chọn một màu hoặc ký hiệu liên quan đến hai bạn. Kiểm tra size và thời gian chuẩn bị trước dịp lễ, tránh đặt quá sát ngày nếu cần tùy chỉnh.','qua-tang-thoi-trang-nguoi-yeu'],
['ao-doi-ky-niem','Áo đôi kỷ niệm ngày yêu: món quà nhỏ lưu giữ khoảnh khắc lớn','sweater','Ghi lại kỷ niệm','Ngày gặp nhau, địa điểm hẹn đầu tiên hoặc một câu nói quen thuộc có thể trở thành chi tiết trên áo. Chọn thông tin cả hai thoải mái chia sẻ.','Mặc lại nhiều lần','Đặt chi tiết nhỏ ở ngực hoặc tay áo nếu muốn dùng thường xuyên. Kết hợp với quần jeans hoặc chân váy tùy phong cách riêng.','bao-quan-ao-in-hinh'],
['ao-doi-cho-cap-moi-yeu','Mới yêu có nên mặc áo đôi? Gợi ý mẫu áo tinh tế, dễ thương','longsleeve','Bắt đầu nhẹ nhàng','Hai người không nhất thiết mặc áo giống nhau. Có thể chọn cùng bảng màu, cùng kiểu cổ áo hoặc một họa tiết nhỏ để giữ cá tính.','Chọn dịp phù hợp','Thử phối trong buổi cà phê hoặc dạo phố. Hỏi ý kiến người kia về màu và độ rộng trước khi mua, tránh tạo áp lực phải mặc đồ đôi.','phoi-do-doi-khong-giong-nhau'],
['ao-doi-vo-chong','Gợi ý áo đôi cho vợ chồng mặc đi chơi và du lịch','hoodie','Chuẩn bị theo lịch trình','Chọn áo thun cho hoạt động ban ngày và áo dài tay khi cần thêm lớp mặc. Ưu tiên đồ dễ phối với những chiếc quần đã chuẩn bị.','Phối ảnh du lịch','Tông kem, xám và mocha dễ phối với nhau trong ảnh. Dùng phụ kiện riêng để mỗi người vẫn có phong cách riêng, mang thêm áo dự phòng khi cần.','cach-phoi-do-doi'],
['chon-chat-lieu-ao-doi','Cotton, cotton 2 chiều hay 4 chiều: nên chọn chất liệu nào cho áo đôi?','tshirt','Hiểu thông tin vải','Cotton nói về thành phần sợi; 2 chiều và 4 chiều mô tả hướng co giãn. Hai đặc tính này không loại trừ nhau. Cần xem thành phần và độ co giãn thực tế trên nhãn.','Chọn theo nhu cầu','Nếu ưu tiên vận động, thử độ co giãn và khả năng trở lại hình dạng ban đầu. Nếu thích form đứng, kiểm tra độ dày và độ rủ. Không suy ra chất lượng chỉ từ tên gọi.','ao-boxy-fit-la-gi'],
['cach-giat-va-bao-quan-ao-doi','Cách giặt và bảo quản áo thun đôi bền màu, giữ form lâu','tshirt','Trước khi giặt','Đọc nhãn chăm sóc, phân loại màu và lộn trái áo in. Tránh chà trực tiếp lên hình in; chọn chế độ giặt phù hợp với hướng dẫn của sản phẩm.','Sau khi giặt','Phơi nơi thoáng theo nhãn chăm sóc, tránh vắt xoắn mạnh. Gấp áo khi khô và không là trực tiếp lên hình in.','bao-quan-ao-in-hinh'],
['vi-sao-chon-ao-doi-duetto','Vì sao nên chọn áo đôi tại DUETTO?','sweater','Phong cách thương hiệu','DUETTO hướng đến thời trang đôi streetwear với thông điệp Two Souls, One Vibe. Các dòng áo thun, hoodie, sweater và longsleeve tạo nhiều lựa chọn theo sở thích.','Trải nghiệm lựa chọn','Xem hình ảnh sản phẩm, thông tin size và chính sách công bố trên website trước khi quyết định. Nếu muốn cá nhân hóa, tham khảo trang Customize để tìm hiểu lựa chọn hiện có.','cach-phoi-do-doi'],
['bo-suu-tap-ao-doi-duetto','Khám phá bộ sưu tập áo đôi dành cho những cặp đôi thích đồng điệu','longsleeve','Bốn dòng sản phẩm','Áo thun phù hợp cách phối đơn giản; longsleeve có tay dài; hoodie có mũ; sweater cổ tròn dễ phối theo lớp. Chọn theo thời tiết và sở thích.','Tạo bộ đồ riêng','Thử kết hợp hai dòng áo trong cùng bảng màu hoặc cùng kiểu áo với hai màu khác nhau. Tham khảo bảng size và hình sản phẩm để chọn phù hợp.','hoodie-va-sweater']
];
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const exists=p=>fs.existsSync(path.join(root,p));
const main=/<main\b[^>]*>[\s\S]*?<\/main\s*>/i;
const template=read('blog/ao-boxy-fit-la-gi.html'), listing=read('blog.html');
if(!main.test(template)||!main.test(listing)||!/<\/head>/i.test(template)) throw Error('Template or blog.html has no main/head; no changes made.');
const plans=new Map(), cards=[];
for(const [slug,title,cat,h1,p1,h2,p2,related] of rows){
 const file='blog/'+slug+'.html', img=['IMG/look-'+cat+'.jpg','IMG/'+cat+'-01.jpg'].find(exists);
 if(!img||!exists(cat+'.html')||!exists('blog/'+related+'.html')) throw Error('Missing image or link for '+slug);
 const url=base+file, desc=(p1.split('. ')[0]+'. '+p2.split('. ')[0]+'.').slice(0,155).trim();
 const body='<main><div class="container"><article class="db-article"><p><a href="../blog.html">Blog DUETTO</a> / '+esc(title)+'</p><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p><img class="db-cover" src="../'+img+'" alt="'+esc(title)+'"><nav class="db-toc" aria-label="Mục lục"><strong>Mục lục</strong><ul><li><a href="#chon">'+esc(h1)+'</a></li><li><a href="#phoi">'+esc(h2)+'</a></li></ul></nav><section id="chon"><h2>'+esc(h1)+'</h2><p>'+esc(p1)+'</p></section><section id="phoi"><h2>'+esc(h2)+'</h2><p>'+esc(p2)+'</p></section><section><h2>Gợi ý từ DUETTO</h2><p>Tham khảo <a href="../'+cat+'.html">danh mục '+cat+'</a> và <a href="../size-guide.html">hướng dẫn chọn size</a> để tìm lựa chọn phù hợp. Đọc thêm: <a href="'+related+'.html">'+esc('bài viết liên quan')+'</a>.</p><p><a href="../collection.html">Khám phá bộ sưu tập DUETTO</a></p></section></article></div></main>';
 let html=template.replace(main,()=>body).replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*>/gi,m=>/\b(?:name|property)\s*=\s*["'](?:description|keywords|og:[^"']+|twitter:[^"']+)["']/i.test(m)?'':m).replace(/<link\b[^>]*>/gi,m=>/\brel\s*=\s*["'](?:canonical|alternate)["']/i.test(m)?'':m).replace(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
 const meta=(k,v,prop=false)=>'<meta '+(prop?'property':'name')+'="'+k+'" content="'+esc(v)+'">';
 const schema=JSON.stringify({'@context':'https://schema.org','@type':'BlogPosting',headline:title,description:desc,image:base+img,url,mainEntityOfPage:url,author:{'@type':'Organization',name:'DUETTO'},publisher:{'@type':'Organization',name:'DUETTO'}}).replace(/</g,'\\u003c');
 const head=['<title>'+esc(title)+' | DUETTO</title>',meta('description',desc),'<link rel="canonical" href="'+url+'">',meta('og:title',title,true),meta('og:description',desc,true),meta('og:type','article',true),meta('og:url',url,true),meta('og:image',base+img,true),meta('twitter:card','summary_large_image'),meta('twitter:title',title),meta('twitter:description',desc),meta('twitter:image',base+img),'<script type="application/ld+json">'+schema+'</script>'].join('\n');
 html=html.replace(/<\/head>/i,()=>head+'\n</head>');
 if(!exists(file)) plans.set(file,html);
 cards.push('<article class="db-card"><a href="'+file+'"><img loading="lazy" src="'+img+'" alt="'+esc(title)+'"></a><h2><a href="'+file+'">'+esc(title)+'</a></h2><p>'+esc(desc)+'</p><a href="'+file+'">Đọc bài viết</a></article>');
}
const begin='<!-- DUETTO STEP07 START -->', end='<!-- DUETTO STEP07 END -->';
const block=begin+'\n<section class="container"><h2>Bài viết mới từ DUETTO</h2><div class="db-grid">'+cards.join('\n')+'</div></section>\n'+end;
const clean=listing.replace(/<!-- DUETTO STEP07 START -->[\s\S]*?<!-- DUETTO STEP07 END -->/g,'');
const updated=clean.replace(/<\/main\s*>/i,()=>block+'\n</main>');
// Do not introduce whitespace changes on reruns.
const stable=listing.includes(begin)&&listing.includes(block);
if(!stable&&updated!==listing) plans.set('blog.html',updated);
const before=fs.readdirSync(path.join(root,'blog')).filter(x=>x.endsWith('.html')).length;
const report=['DUETTO STEP 07 - BLOG','Mode: '+(apply?'APPLY':'PREVIEW'),'Articles before: '+before,'New articles: '+[...plans.keys()].filter(x=>x.startsWith('blog/')).length,'Files changed/proposed: '+plans.size,...plans.keys()];
if(apply&&plans.size){
 const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP07_BACKUP_'));
 fs.writeFileSync(path.join(backup,'manifest.json'),JSON.stringify([...plans.keys()].map(file=>({file,existed:exists(file)})),null,2));
 const done=[];
 try{for(const [file,html] of plans){if(exists(file)){const dst=path.join(backup,file);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(path.join(root,file),dst);}done.push(file);fs.writeFileSync(path.join(root,file),html);}}
 catch(e){for(const file of done.reverse()){const src=path.join(backup,file);if(fs.existsSync(src))fs.copyFileSync(src,path.join(root,file));else fs.rmSync(path.join(root,file),{force:true});}throw e;}
 report.push('Backup: '+backup);
}
report.push('Sitemap must be regenerated after applying.','Review Live Server before publishing.');
const output=report.join('\n'); console.log(output);fs.writeFileSync(path.join(path.dirname(root),'DUETTO_STEP07_BLOG_REPORT.txt'),output);
