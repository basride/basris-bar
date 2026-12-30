/* Örnek içerik: Limon Kafe */
{const U=window.SITE.urunler,al=(i,x)=>({...U[i],rozet:undefined,yorum:undefined,sir:undefined,...x});
Object.assign(window.SITE,{marka:'Limon Kafe',logo:'img/ornek/kafe-logo.svg',logoKucuk:'img/ornek/kafe-logo.svg',acilis:[['Limon','Kafe'],'Soğuk, renkli, taze'],kapanis:['Bir tane daha?','İçeceklere dön'],slogan:'Soğuk, renkli, taze',whatsapp:'',adres:'Örnek Caddesi 24',cephe:null,yilbasi:null,firsat:null,yasSor:undefined,aksam:'23:59',
 saat:{acilis:'08:00',kapanis:'22:00',mutfak:'21:30',bar:'21:45'},vergi:'Fiyatlara KDV dahildir.',
 gruplar:[['kahve','Kahveler'],['meyve','Meyveliler']],
 urunler:[
  al(1,{grup:'kahve',ad:'Karamelli Soğuk Latte',tur:'Espresso, süt ve karamel',vurgu:'Öğleden sonra arkadaşı',aciklama:'Çift espresso, soğuk süt ve bardağın kenarından süzülen karamel.',fiyat:190,notu:'Çok tatlı gelirse karameli yarıya indirtin.'}),
  al(5,{grup:'kahve',ad:'Mokalı Buzlu Kahve',tur:'Espresso ve bitter çikolata',vurgu:'Tatlı niyetine',aciklama:'Bitter çikolata sıcak espressoda erir, sonra buzla buluşur.',fiyat:210,notu:'Brownie ile birlikte söyleyin.'}),
  al(0,{grup:'kahve',ad:'Buzlu Matcha',tur:'Yeşil çay ve süt',vurgu:'Kahvesiz ayıklık',aciklama:'Taş değirmende çekilmiş matcha, soğuk süt ve hafif vanilya.',fiyat:220,notu:'Yulaf sütüyle daha yumuşak olur.'}),
  al(2,{grup:'meyve',ad:'Çilekli Süt',tur:'Ezilmiş çilek ve krema',vurgu:'Çocukluk tadı',aciklama:'Taze çilek ezilir, süzülmez; parçaları bardağın dibinde kalır.',fiyat:180,notu:'Kafein yok, çocuklar da içebilir.'}),
  al(3,{grup:'meyve',ad:'Mangolu Buzlu Çay',tur:'Mango ve çarkıfelek',vurgu:'Sütsüz ve ferah',aciklama:'Demli siyah çay, mango püresi ve bol buz.',fiyat:170,notu:'Süt sevmeyenlere ilk önerimiz.'}),
  al(4,{grup:'meyve',ad:'Yaban Mersini Köpüğü',tur:'Yaban mersini ve lavanta',vurgu:'Fotoğraflık',aciklama:'Yaban mersini ve sütün kendi kendine karıştığı mor dalgalar.',fiyat:195,notu:'Karıştırmadan önce bir fotoğraf çekin.'})],
 atistirma:[['Çikolatalı brownie','Ilık gelir, üstünde vanilyalı krema.',210,'Buzlu Matcha','Mokalı Buzlu Kahve','img/a-brownie.webp'],['Kurabiye tabağı','Tereyağlı, fındıklı ve damla çikolatalı.',160,'Çilekli Süt','Karamelli Soğuk Latte','img/a-kurabiye.webp'],['Meyve tabağı','Günün meyveleri, soğuk servis.',230,'Mangolu Buzlu Çay','Yaban Mersini Köpüğü','img/a-meyve.webp'],['Peynir tabağı','İki çeşit peynir, üzüm ve kraker.',260,'Mangolu Buzlu Çay','Buzlu Matcha','img/a-peynir.webp']],
 ruh:{kahve:[['Tatlı',['Karamelli Soğuk Latte','Mokalı Buzlu Kahve']],['Sakin',['Buzlu Matcha']],['Yoğun',['Mokalı Buzlu Kahve']]],meyve:[['Ferah',['Mangolu Buzlu Çay']],['Sütlü',['Çilekli Süt','Yaban Mersini Köpüğü']]]},
 malzemeler:[['cekirdek','Kahve çekirdeği','Haftada iki kez taze kavrulur.',0],['cikolata','Bitter çikolata','Kalıptan kırılır.',1],['filiz','Matcha yaprağı','Gölgede büyür.',2],['cilek','Çilek','Ezilir ama süzülmez.',3],['mango','Mango','Olgunlaşmadan soyulmaz.',4],['mersin','Yaban mersini','Rengini kendisi verir.',5]],
 hikaye:['Küçük bir köşe kafesi','Kahveyi taze kavurur, meyveyi o gün soyarız. Laptopla çalışana priz, kitap okuyana sessiz köşe var.'],
 etkinlikler:[[2,'18:00','Kitap kulübü','Ayda bir kitap, her salı bir bölüm. Yeni gelenlere yer var.','#f7d34c'],[6,'11:00','Latte sanatı','Baristamızla köpük çizme denemesi, malzeme bizden.','#ffb3c6']],
 sorular:[['Priz var mı?','Duvar kenarındaki bütün masalarda var.'],['Bitkisel süt var mı?','Yulaf ve badem sütü var.'],['Evcil hayvanımla gelebilir miyim?','Dış masalarda elbette.']],
 adimlar:[['Seç','Listeden birini kaydırıp bul.'],['Kendine uydur','Boyu, sütü ve tatlılığı sen söyle.'],['İç','Karıştırmadan önce bir fotoğrafını çek.']],
 sozler:{'Şu an Basri’s Bar’da çalıyor':'Şu an kafede çalıyor','Barmenden not':'Baristadan not','Barmenin seçimi':'Baristanın seçimi','Bar son sipariş':'Son içecek siparişi'}})}
