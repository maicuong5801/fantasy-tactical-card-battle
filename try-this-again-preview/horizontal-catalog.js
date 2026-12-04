// Canonical skill catalog shared by character menu and combat. Rules unchanged from Combat 007.
const CharacterSkillCatalog=(()=>{
const H='HP',A='ATK',M='S.ATK',P='DEF',Q='S.DEF',S='SPD';
const data=[
['Thánh kiếm sư','Thánh Kiếm Hộ Mệnh',3,{heal:25,shield:15},'Thánh ân','Lần đầu HP xuống dưới 50%, hồi 2 HP.'],
['Kiếm sĩ','Liên Trảm',2,{coef:140,type:A,hits:2},'Kiếm ý','Đòn đánh thường thứ ba tăng 20% sát thương.'],
['Ma kiếm sư','Ma Kiếm Xâm Thực',3,{coef:110,type:M,debuff:[Q,2,2]},'Ma lực xâm thực','Tăng 15% sát thương lên mục tiêu bị giảm S.DEF.'],
['Thánh chiến sĩ','Thánh Vực',3,{heal:25,buff:[P,2,2]},'Thánh thể','Tăng 1 S.DEF trong suốt trận.'],
['Trọng kiếm sĩ','Phá Sơn',3,{coef:140,type:A,pierce:.2},'Trọng kích','Đòn đánh thường đầu trận tăng 20% sát thương.'],
['Ma chiến sĩ','Ma Kiếm Chấn Địa',3,{coef:120,type:M,debuff:[S,1,2]},'Ma giáp','Sau khi dùng kỹ năng nghề, tăng 1 S.DEF trong 2 lượt.'],
['Tank vật lý','Bất Động Thành',3,{guard:.4,guardType:A,dur:2},'Thiết thể','Tăng 2 DEF suốt trận.'],
['Tank phép','Ma Pháp Phản Chấn',4,{guard:.4,guardType:M,dur:2,reflect:.25},'Kháng ma','Tăng 2 S.DEF suốt trận.'],
['Tế tư','Phúc Âm',3,{heal:25,buff:[A,1,2]},'Phước lành','Hồi thêm 1 HP khi dùng kỹ năng nghề lên mục tiêu dưới 50% HP.'],
['Cuồng chiến sĩ','Huyết Nộ',2,{coef:110,type:A,rage:true},'Cuồng huyết','Tăng 2 ATK khi HP dưới 30%.'],
['Ma chùy sư','Chấn Hồn',3,{coef:110,type:M,debuff:[A,2,2]},'Chấn động','Đòn đánh thường thứ ba giảm 1 S.DEF trong 1 lượt.'],
['Y sư','Giải Độc',2,{heal:20,cleanse:true},'Dược tính','Vật phẩm hồi máu dùng lên bản thân hồi thêm 1 HP.'],
['Sát thủ','Đoạt Mệnh',2,{coef:120,type:A,execute:true},'Tiên phát','Đòn đánh đầu tiên tăng 20% sát thương nếu SPD cao hơn mục tiêu.'],
['Ma sát thủ','Ảnh Độc',3,{coef:90,type:M,poison:[2,2]},'Độc tâm','Tăng 15% sát thương phép lên mục tiêu đang nhiễm độc.'],
['Hộ sinh giả','Hộ Mệnh',3,{heal:25,guard:.2,dur:1,next:true},'Sinh khí','Hồi 1 HP bản thân mỗi khi dùng kỹ năng hồi phục thành công.'],
['Đao khách','Hoành Trảm',2,{coef:140,type:A},'Đao thế','Đánh thường hai lượt liên tiếp tăng 15% sát thương đòn thứ hai.'],
['Ma đao sư','Huyết Nguyệt',3,{coef:120,type:M,healDown:[.25,2]},'Nguyệt thực','Tăng 15% sát thương phép khi HP bản thân dưới 50%.'],
['Tu sĩ','Tịnh Tâm',3,{heal:20,immune:2},'Tâm tĩnh','Lần đầu bị giảm thuộc tính trong trận, vô hiệu hiệu ứng.'],
['Võ sĩ','Tam Liên Kích',3,{coef:150,type:A,hits:3},'Quyền ý','Sau mỗi hai đòn thường, tăng 1 ATK trong 2 lượt, không cộng dồn.'],
['Chú thuật sư','Trì Trệ Chú',3,{coef:100,type:M,debuff:[S,2,2]},'Tàn chú','Tăng 15% sát thương nếu SPD đối thủ đang bị giảm.'],
['Linh kiếm sư','Sinh Mệnh Chi Kiếm',3,{heal:25,buff:[S,2,2]},'Linh động','Tăng 1 SPD suốt trận.'],
['Samurai','Nhất Thiểm',2,{coef:130,type:A,fast:true},'Kiếm tâm','Đánh thường tăng 10% sát thương khi SPD cao hơn đối thủ.'],
['Quỷ kiếm sư','Quỷ Nguyệt Trảm',2,{coef:150,type:M,self:2},'Quỷ huyết','Tăng 2 S.ATK khi HP dưới 30%.'],
['Mục sư','Đại Trị Liệu',4,{heal:40},'Thần ân','Mỗi kỹ năng hồi máu của bản thân tăng thêm 1 HP.'],
['Chiến pháp sư','Ma Lực Cường Hóa',3,{coef:120,type:A,buff:[A,2,2]},'Ma võ','Khi Điều tức, tăng 1 ATK trong 2 lượt.'],
['Pháp sư','Ma Lực Bộc Phát',2,{coef:140,type:M},'Ma lực tuần hoàn','Lần đầu dùng kỹ năng nghề hoàn lại 1 NL (chuyển đổi từ giảm hồi chiêu; tạm).'],
['Sinh mệnh sứ','Chuyển Giao Sinh Mệnh',4,{heal:40,selfPct:10},'Sinh mệnh cộng hưởng','Hồi 2 HP bản thân sau mỗi hai lần Điều tức.'],
['Đoạt mệnh giả','Huyết Liêm',3,{coef:120,type:A,drain:.3},'Hút huyết','Đánh thường trúng mục tiêu hồi 1 HP.'],
['Tử thần','Ấn Tử Vong',3,{coef:110,type:M,healDown:[.5,2]},'Thu hoạch','Tăng 20% sát thương lên mục tiêu dưới 20% HP.'],
['Thánh thương sư','Thánh Quang',3,{heal:25,buff:[Q,2,2]},'Thánh lực','Hồi thêm 1 HP khi mục tiêu đang bị debuff.'],
['Thương sĩ','Quán Xuyên',2,{coef:130,type:A,pierce:.25},'Xuyên giáp','Đòn đánh thường bỏ qua 10% DEF.'],
['Ma thương sư','Lôi Thương',3,{coef:120,type:M,debuff:[P,1,2],debuff2:[Q,1,2]},'Lôi lực','Đòn đánh thường thứ ba tăng 20% sát thương phép.'],
['Thánh vệ','Hộ Vệ Thánh Ấn',4,{heal:20,shield:25},'Hộ thân','Bắt đầu trận với lá chắn 10% HP.'],
['Giáo binh','Nghênh Kích',3,{counter:150,dur:2},'Chiến thế','Tăng 1 DEF và 1 S.DEF suốt trận.'],
['Ma giáo sĩ','Phong Ấn',4,{coef:100,type:M,seal:1},'Áp chế','Tăng 15% sát thương lên mục tiêu bị phong ấn.'],
['Thiền sư','Điều Hòa Sinh Khí',4,{hot:[10,3]},'Thiền định','Mỗi lần Điều tức hồi 1 HP.'],
['Võ tăng','Phá Thế',3,{coef:120,type:A,removeBuff:true},'Võ thể','Tăng 1 ATK và 1 DEF suốt trận.'],
['Linh thuật sư','Linh Vực',3,{coef:110,type:M,debuff:[M,2,2]},'Linh thức','Sau mỗi lần Điều tức, tăng 1 S.ATK trong 2 lượt.'],
['Linh cung sư','Sinh Mệnh Chi Tiễn',3,{heal:20,hot:[10,1]},'Sinh lực','Lần đầu dùng kỹ năng nghề hồi thêm 2 HP.'],
['Cung thủ','Xuyên Tâm Tiễn',2,{coef:130,type:A,pierce:.2},'Tinh chuẩn','Đòn đánh thường thứ ba tăng 25% sát thương.'],
['Ma cung thủ','Tinh Vũ',3,{coef:140,type:M,hits:3},'Tinh lực','Tăng 1 S.ATK và 1 SPD suốt trận.']
];
const classes=new Map(data.map(([job,name,cost,effect,passive,desc])=>[job,{id:'class',name,cost,effect,passive,desc}]));
const outside=[
['heal','Trị Liệu',2,{heal:20}],['regen','Tái Sinh',3,{hot:[8,3]}],['clean','Thanh Tẩy',2,{heal:10,cleanse:true}],['rescue','Cứu Rỗi',5,{heal:50,lowOnly:true,once:true}],['shield','Lá Chắn Sinh Mệnh',3,{shield:30}],['speed','Gia Tốc',2,{buff:[S,2,2]}],['weak','Suy Nhược',2,{debuff:[A,3,2]}],['magicweak','Ma Suy',2,{debuff:[M,3,2]}],['break','Phá Thủ',3,{debuff:[P,2,2],debuff2:[Q,2,2]}],['slow','Trì Trệ',2,{debuff:[S,2,2]}],
['power','Cường Kích (thử)',2,{coef:130,type:A}],['magicpower','Phá giáp phép (thử)',3,{coef:120,type:M,pierce:.2}],['magicshield','Ma Khiên (thử)',3,{guard:.4,guardType:M,dur:2}],['will','Chiến Ý (thử)',2,{buff:[A,2,2]}]
];
const learned=new Map(outside.map(([id,name,cost,effect])=>[id,{id,name,cost,effect}]));

function describe(k){if(!k)return 'Không có';const e=k.effect||{},arr=[];if(e.coef)arr.push(e.coef+'% '+e.type+(e.hits?' / '+e.hits+' đòn':''));if(e.heal)arr.push('hồi '+e.heal+'% HP');if(e.hot)arr.push('hồi '+e.hot[0]+'% HP × '+e.hot[1]+' lượt');if(e.shield)arr.push('chắn '+e.shield+'% HP');if(e.buff)arr.push('+'+e.buff[1]+' '+e.buff[0]+' / '+e.buff[2]+' lượt');if(e.debuff)arr.push('−'+e.debuff[1]+' '+e.debuff[0]+' / '+e.debuff[2]+' lượt');if(e.debuff2)arr.push('−'+e.debuff2[1]+' '+e.debuff2[0]);if(e.pierce)arr.push('bỏ qua '+e.pierce*100+'% phòng thủ');if(e.guard)arr.push('giảm '+e.guard*100+'% sát thương '+(e.guardType||'')+' / '+e.dur+' lượt');if(e.reflect)arr.push('phản '+e.reflect*100+'%');if(e.counter)arr.push('phản kích '+e.counter+'%');if(e.poison)arr.push('độc '+e.poison[0]+' HP × '+e.poison[1]+' lượt');if(e.healDown)arr.push('giảm hồi máu '+e.healDown[0]*100+'%');if(e.seal)arr.push('phong ấn '+e.seal+' lượt');if(e.cleanse)arr.push('xóa 1 debuff');if(e.immune)arr.push('miễn 1 debuff');if(e.drain)arr.push('hút máu '+e.drain*100+'%');if(e.self||e.selfPct)arr.push('tự mất '+(e.self||e.selfPct+'%')+' HP');if(e.rage)arr.push('tăng tới 150% theo HP mất');if(e.execute)arr.push('150% khi địch dưới 30% HP');if(e.fast)arr.push('150% nếu nhanh hơn');if(e.removeBuff)arr.push('xóa buff phòng thủ');if(e.once)arr.push('1 lần/trận, HP dưới 30%');return k.name+' · '+k.cost+' NL'+(arr.length?' — '+arr.join(' · '):'')}

return {data,outside,classes,learned,describe};
})();