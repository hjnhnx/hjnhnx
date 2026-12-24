import type { ReactNode } from "react";
import type { Section } from "./guide-content";

// The games' rules in full, for ROD AI only (the guide page keeps one line a game: each game has its own 📖 Cách chơi
// or Luật chơi). Keep in step with the games when their rules change.

const B = ({ children }: { children: ReactNode }) => <b>{children}</b>;

export const GAME_RULES_FOR_AI: Section[] = [
  {
    title: "Luật game chi tiết",
    topics: [
      {
        icon: "🎮",
        title: "Luật game",
        steps: [
          <>
            <B>⚔️ Song đấu Bốc Đầu</B> (đúng 2 người, cần đăng nhập): chủ phòng tạo phòng, gửi mã 4 số, chọn <B>xe cho cả hai</B> (mọi xe
            trừ 2 cẳng, kể cả Exciter và R 1250 GS chưa mở khoá, hoặc 🎲 Ngẫu nhiên) rồi bấm <B>⚔️ Bắt đầu song đấu</B>. Không có ai đấu
            cùng thì chủ phòng bấm <B>🤖 + Bot</B> để đấu với máy (đấu với máy không lưu kết quả); bấm <B>Bỏ bot</B> để cho bot ra.
          </>,
          <>
            Song đấu: hai máy đếm ngược 3‑2‑1 rồi cùng chạy trên <B>cùng một con đường</B> (vật cản, vật phẩm, chim, máy bay giống hệt nhau;
            tốc độ tăng theo quãng đường, như nhau cho cả hai). Đối thủ hiện là một <B>bóng mờ</B> có tên trên đầu; ra khỏi màn hình thì
            hiện “◀ tên −35m” hoặc “tên +80m ▶”. Ai <B>ngã trước thì thua</B> (không hồi sinh); hai người ngã cách nhau dưới nửa giây thì ai
            đi xa hơn thắng; hết <B>5 phút</B> mà cả hai còn chạy thì ai nhiều điểm hơn thắng. Mất kết nối quá 10 giây là thua.
          </>,
          <>
            Song đấu: nút <B>🎁 Gửi hiệu ứng</B> (thay chỗ nút tạm dừng, 15 giây một lần) gửi đối thủ một hiệu ứng bất lợi ngẫu nhiên trong
            5 giây: 🍺 say xỉn, 🔧 hỏng IC, 🎈 lốp non hoặc 🌫️ sương mù. Khiên 🛡️ chặn được; vừa trúng thì được 3 giây miễn nhiễm. Trong
            song đấu <B>không có</B> bá khí, cửa hàng, hồi sinh, xăng, Kim Anh, tạm dừng; kỹ năng xe vẫn dùng như thường. Đấu xong, chủ
            phòng bấm <B>⚔️ Đấu lại</B> (đường mới) hoặc <B>🏍️ Đổi xe</B> (về sảnh chờ, giữ phòng và đối thủ).
          </>,
          <>
            <B>🛞 Chuyền lốp</B> (2–12 người): lốp “của ai đó trong nhóm” sắp nổ, rơi vào tay một người. Đang cầm lốp thì trả lời đúng câu
            hỏi nhanh là lốp tự chuyền cho một người ngẫu nhiên còn lại; lốp vừa tới tay ai thì ít nhất 3 giây sau mới có thể nổ. Lốp nổ
            trong tay ai thì người đó bị loại; người cuối cùng thắng.
          </>,
          <>
            <B>⛰️ Vượt Đèo</B> (chơi một mình, không cần chờ ai): chạm màn hình để Ride or Die bay lên vượt đèo, lách qua khe giữa các cột
            đá. Qua mỗi cột được 1 điểm; đâm cột hoặc rơi xuống đường là thua. Điểm cao nhất tuần của bạn được lưu lên bảng xếp hạng.
          </>,
          <>
            <B>🧩 Ghép Xế</B> (chơi một mình): bảng 7 × 8 ô toàn các xe của Bốc Đầu. Chạm 2 xe giống nhau mà nối được bằng một đường gấp
            khúc tối đa 2 lần, đi qua ô trống (cả vòng ngoài bảng), thì cả hai biến mất. Dọn sạch 28 cặp càng nhanh càng tốt: bảng xếp hạng
            xếp ai giải nhanh nhất. Hết nước đi thì tự xáo lại (miễn phí); mỗi lần bấm 💡 gợi ý hoặc 🔀 xáo bảng cộng 3 giây. Nút{" "}
            <B>🌀 Chế độ hỗn loạn</B> (dưới nút Bắt đầu): ghép xong mỗi cặp là bảng tự xáo lại, không có nút xáo; có bảng xếp hạng riêng.
          </>,
          <>
            <B>⏫ Lên Đời</B> (chơi một mình): trò 2048 nhưng thay số bằng xe, bảng 4 × 4; ghép ra Harley 48 lần đầu thì bảng mở rộng thành
            5 × 5 (thêm một cột bên phải, một hàng bên dưới, các xe giữ nguyên chỗ). Từ Z1000 trở lên, mỗi lần ghép ra một xe thì được tặng
            thêm 1 xe bậc ngay dưới nó (ra Z1000 tặng CL500, ra Harley tặng Z1000, ra GS tặng Harley, ra Exciter tặng GS, ra 2 cẳng tặng
            Exciter), rơi vào một ô trống bất kỳ; xe tặng không tính điểm. Vuốt (hoặc phím mũi tên) để dồn cả bảng về một phía; 2 xe giống
            nhau đâm vào nhau thì lên đời thành xe bậc trên, được cộng điểm bằng số của xe mới. Thang 13 bậc: Xe lăn (2), Xe đạp (4), TFX
            (8), MT-15 (16), R15 (32), XR190L (64), Rebel 300 (128), CL500 (256), Z1000 (512), Harley 48 (1024), R 1250 GS (2048), Exciter
            thần thánh (4096), và cuối cùng 2 cẳng (8192: giác ngộ, đi hết các xe rồi quay về đi bộ). Mỗi lượt xuất hiện thêm một xe mới:
            90% xe lăn, 9% xe đạp, 1% TFX. Lên tới R 1250 GS được chọn chơi tiếp hay dừng; bảng kín không còn nước đi là hết ván. Không có
            nút đi lại. Bảng xếp hạng tính theo điểm; ván đang chơi dở được giữ lại trên máy.
          </>,
          <>
            <B>🏕️ Thủ Đèo</B> (chơi một mình): thủ thành 20 màn có cốt truyện, cả đoàn giữ lều trại trên đèo. Quái đi theo đường đèo tới
            lều; lọt 1 con mất 1 máu lều (trâu, xe ben mất 2, trùm mất nhiều hơn), lều có 20 máu; lều còn từ 18 máu được 3 sao, từ 10 máu 2
            sao. Màn 1 có 10 đợt, mỗi màn sau thêm 1 đợt (màn 20 có 29 đợt), trùm ra ở đợt cuối màn 5, 10, 15, 20. Không gọi xe, không kéo
            ghép: xe mua ở <B>chợ</B>. Chợ có 5 thẻ (bấm giữ một thẻ để mua hết các thẻ cùng loại), roll 2 xăng, mỗi lần ra thẻ mới có 70%
            một thẻ đắt gấp đôi. Xe chia 5 bậc giá: 1 xăng (Xe lăn, Xe đạp, TFX, Xe máy điện, CBR150R, Suzuki R150, Goldwing, WR155), 2 xăng
            (MT-15, R15, XR190L, Rebel 300, XSR155, Z300, RC 390: mỗi phát kết liễu có 40% được +0,5 sát thương vĩnh viễn, tối đa +30, +80,
            +160 theo 1, 2, 3 sao ở Đèo vô tận, +10, +20, +40 ở màn chính tuyến), 3 xăng (CL500, Duke 790, CB650R, Trident 660, Monster 821,
            Ninja 650, CB500X), 4 xăng (Harley 48, R 1250 GS, Z1000, Speed Triple, MT-09: mỗi quái hạ gục +6 sát thương vào kho chung của
            mọi MT-09, cứ 300 sát thương đã tích thì mỗi phát thêm 0,25% máu tối đa của quái, bắn nhanh thêm 2% và thêm 0,2% kết liễu ngay
            quái thường; kho chỉ tính đủ cho MT-09 trên bãi, MT-09 ở hàng chờ kể cả ô nạp chỉ được 10%) và 5 xăng (Exciter, 2 cẳng,
            Hayabusa); mỗi xe có kỹ năng riêng, chạm vào xe để xem đúng kỹ năng khi đang chơi. Mua đủ 3 chiếc giống nhau là tự lên 1 sao, kể
            cả xe đang đánh trên bãi; tối đa 3 sao = 9 chiếc (thẻ sắp lên 2 sao có nền vàng nhạt, chiếc thứ 9 nhấp nháy; xe đã 3 sao thì chợ
            ra ít đi một nửa). Xe 3 sao loại 1–4 xăng mạnh thêm 5%, 10%, 15%, 20%; xe 5 xăng lên sao mạnh vọt. Tầm bắn theo sao: 1 sao tới
            con đường sát ô, 2 sao qua 2 con đường, 3 sao cả bản đồ (xe 5 xăng và MT-09 luôn cả bản đồ; Harley 48 và R 1250 GS: 1 sao đã qua
            2 con đường, 2 sao cả bản đồ). Kho có giới hạn số chiếc mỗi xe (22, 19, 18, 12, 9 theo bậc; riêng MT-09 chỉ 9 chiếc); 2 cẳng 3
            sao hoá <B>Máy cày</B> (thành tựu nông dân): cứ 0,8 giây phóng 1 tên lửa nhỏ. Bấm nâng chợ là lên 1 cấp (8, 16, 32, 48, 80, 105,
            200, 348 xăng; lên cấp 6 phải bấm 2 lần, cấp 7 bấm 3 lần, cấp 8 bấm 5 lần, cấp 9 bấm 6 lần, giá chia đều mỗi lần; mỗi khi qua
            đợt giá lần bấm kế tiếp tự giảm 2 xăng, giảm hết thì tự lên): tỉ lệ ra xe xịn cao hơn (xe 5 xăng chỉ ra từ cấp 7: 0,1%, cấp 8:
            0,5%, cấp 9: 1,75%) và bãi chứa thêm xe (Đèo vô tận: chợ cấp 1–9 cho 3, 5, 7, 8, 9, 10, 11, 13, 15 xe, đủ 15 ô ở cấp 9). Xăng có
            khi qua đợt (6, tăng dần tới 15, cộng lãi mỗi 10 xăng đang giữ được thêm 1, tối đa 10), hạ trùm (+5) và can 🛢️ trên đường (+1);
            bán xe hoàn đủ tiền. Hàng chờ 8 ô, xe ở hàng chờ không đánh. Kéo xe vào ô trống để dời chỗ (đang có quái thì xe phải dắt 1 giây
            mới bắn), vào xe khác để đổi chỗ, vào 🗑️ để bán. Bấm 📊 xem sát thương từng xe trong đợt (kèm % trên tổng). Quái vừa đổ đèo được
            miễn nhiễm sát thương 1 giây. Quái: gà, chó, muỗi (cả đàn), trâu, sương mù (tàng hình tới khi lại gần xe hoặc bị GS soi), xe ben
            (có giáp, Harley phá giáp), gió lốc (quái quanh nó chạy nhanh hơn). Trùm: Mèo nhảy cóc và ngủ giữa đường; Đèn Đỏ bật đỏ thì xe
            dừng bắn, bật xanh thì xe bắn gấp đôi; Thần Chết khoá lần lượt từng xe, mỗi xe đứng im 2 giây; trùm cuối màn 20 giữ bí mật tới
            khi gặp. Lần đầu hạ mỗi trùm (đã đăng nhập) được thưởng bá khí dùng ở cửa hàng Bốc Đầu: Mèo 1.000, Đèn Đỏ 2.000, Thần Chết
            3.000, trùm cuối 5.000. <B>♾️ Đèo vô tận: Chợ xe</B> luôn mở, không cần qua 20 màn: cùng luật chợ, bãi 15 ô, 149 đợt (thêm Honda
            Cub, Honda Lead; hạ trùm đợt 10 được quay 1 lần vòng Cơ duyên phượt thủ: 3 máy nhân bản mini cho xe từ 3 xăng trở xuống, 10 lần
            roll miễn phí, 1 xe 4 xăng, 20 xăng, 1 xe 2 xăng 2 sao, hoặc mỗi lần bấm nâng chợ đều làm mới chợ; qua đợt 60 kích hoạt hệ thống
            mê đi phượt: quay 1 lần nhận ngẫu nhiên 150 xăng, 1 máy nhân bản tạo thêm 1 bản 1 sao của xe bất kỳ, 1 xe 4 xăng 3 sao, mọi xe
            bắn nhanh hơn 10%, hoặc 1 xe 5 xăng 2 sao; qua đợt 149 (trùm của đợt 150 ra ở đợt 149) thì phi đội máy bay ném bom nổ tung mọi
            xe, mỗi xe cộng điểm bằng giá trị của nó × 300, rồi ván kết thúc), cứ 10 đợt một trùm (Mèo, Bò húc lên, Khủng long gầm làm xe
            gần nó bắn chậm, Đèn Đỏ, Thần Chết, Kim Anh; riêng đợt 149 là trùm cuối Điện thoại: gửi thông báo chạy rất nhanh, làm 2 xe mải
            lướt mạng quên bắn, gần hết pin thì cắm sạc hồi máu), lều chỉ 1 máu nhưng lần đầu có quái chạm lều thì máy cày chui ra chạy
            ngược cả con đường cán chết mọi quái (1 lần mỗi ván), lều còn máy cày thì có khiên 🛡️ bên cạnh, tới lúc phi đội tới mà khiên còn
            nguyên thì +100.000 điểm; có nút tua nhanh ×2. <B>🧩 Tộc hệ</B> (chỉ ở Đèo vô tận): đếm số mẫu xe khác nhau đang ở trên bãi
            (hàng chờ không tính), đủ mốc thì có hiệu ứng, xem ở dải tộc hệ trên chợ (chạm để mở bảng). Naked (3/5/7/11 xe: mỗi quái bị hạ
            cho điểm Naked, đủ mốc 10, 100, 1.000, 2.500, 10.000, 25.000, 60.000, 100.000 nhận xăng, roll free, máy nhân bản, xe 4 xăng, xe
            5 xăng, xe Naked mạnh thêm; sau 100.000 cứ thêm 10.000 điểm Naked +100.000 điểm); Yamaha (3/5/7: bắn liên tục thì bốc đầu, bắn
            nhanh gấp đôi và xuyên thêm 1 quái); Honda (3/5/7: thêm lãi theo xăng đang giữ, roll 1 xăng, thẻ Honda giảm nửa giá); Kawasaki
            (3: Green Rage, quái càng gần lều càng bắn nhanh, Z1000 buff cả 8 ô quanh); Sport (3/5/7: chí mạng ×3, mốc cao nổ lan); Địa hình
            (3/5: vũng bùn làm chậm, trượt ngã); Touring (2/3/5: đứng kề nhau mạnh hơn, bóp còi làm trùm choáng); Cào cào (2: đạn nảy, làm
            chậm); Thô sơ (1/3: xe kề bên mạnh hơn, cứu lều 1 lần); Chí tôn (2 cẳng: mọi xe mạnh hơn, mỗi đợt đá quái đầu tiên chạm lều về
            giữa đèo). Bảng xếp hạng của Thủ Đèo tính điểm ở đây: muỗi 25, gà 50, chó 75, Honda Cub 100, sương mù 200, gió lốc và hồn ma
            250, Honda Lead 250, trâu 300, xe ben 400, trùm con của Kim Anh 500; trùm Mèo 10.000, Bò 12.000, Đèn Đỏ và Thần Chết 15.000,
            Khủng long 20.000, Kim Anh 30.000, thông báo 50, Điện thoại 50.000. Đang chơi mà đóng app thì lần sau chơi tiếp từ đầu đợt đang
            dở. Trên bản đồ màn chơi có avatar của mọi người ở màn họ đang chơi tới; chơi lúc offline thì lần sau đăng nhập có mạng tiến độ
            và kỷ lục tự gửi lên.
          </>,
          <>
            <B>🏍️ Bốc Đầu</B> (chơi một mình): chọn xe (R15, MT-15, Z1000, Harley 48… cả xe đạp, máy cày, xe lăn) rồi chạy. Chạm để nhảy qua
            cọc, rào, lốp và ổ gà; đang bay chạm thêm để nhào lộn, mỗi cú +10 và luôn tiếp đất an toàn. Mỗi xe có một <B>kỹ năng</B> riêng
            (nút tròn góc phải, dùng xong chờ hồi chiêu): máy cày húc tung vật cản thành bá khí, Harley có khiên đỡ 2 cú đâm, Z1000 gầm vỡ
            vật cản thành bá khí, xe lăn được ưu tiên dọn đường… Càng xa càng nhiều thử thách: đinh (thủng lốp, chậm), nước và bùn (chậm,
            nhảy thấp), barie (thanh chắn ngang trên cao: đừng nhảy, cứ chạy chui qua bên dưới; nhảy lên là đập vào thanh chắn), chó và
            trâu, xe tải (nhảy lên được nóc thì chạy trên đó, chỉ đâm vào thành mới ngã), đá rơi, sương mù, từ 300 điểm chim và máy bay trên
            trời (nhảy thường không chạm tới, nhảy cao hay bay chong chóng tre thì coi chừng, đâm là ngã), và từ 1500 điểm có vệt nứt quá
            rộng để nhảy qua, phải nhảy lên cầu treo bắc ngang mới đi tiếp được; ngày kéo dài 80 giây rồi tới đêm 40 giây, ban đêm chỉ thấy
            2/3 quãng đường phía trước và tốc độ không tăng. Mỗi 1000 điểm Kim Anh ra đố một câu (phép tính, đoán màu mực của chữ, hoặc đoán
            chìa khoá ở cốc nào sau khi trộn 5 chiếc cốc): đúng được chọn một vật phẩm ngẫu nhiên hoặc 100 bá khí, sai là bị đấm văng khỏi
            xe, −300 điểm. Chọn <B>2 cẳng</B> (đi bộ, mở khoá bằng 1.111 bá khí, không cần đăng nhập) thì xuyên mọi vật cản tới 1000 điểm,
            gặp Kim Anh, rồi bị Vinh hỏi “Sao lại gặp Kim Anh?” và đấm bay hết điểm (trả lời gì cũng vậy), sau đó được bồi thường một xe
            ngẫu nhiên cùng 2 vật phẩm ngẫu nhiên khác nhau và chơi lại từ đầu bằng xe đó (2 cẳng có bảng xếp hạng riêng, không tính vào
            bảng chung; lúc đi bộ chưa có bá khí, nhận xe rồi mới có). Mỗi xe có bảng kỷ lục riêng. Bấm <B>Dẫn đoàn</B> (không có cho 2
            cẳng) để xuất phát một mình rồi nhảy lên đón người 🙋 dọc đường, mỗi người thêm một xe ngẫu nhiên vào đoàn (tối đa 8); đâm vật
            cản thì rớt một xe ở cuối, xe dẫn đoàn rớt sau cùng, rớt nốt là thua; không gặp Kim Anh mà cứ 500 điểm qua một tỉnh, từ Hà Giang
            tới Cà Mau (63 tỉnh), mỗi tỉnh +50 bá khí, đi hết lần đầu nhận huy hiệu 🏅 Xuyên Việt; tốc độ tăng dần như chạy một mình (tối đa
            680), điểm +20% (R 1250 GS dẫn đoàn thêm 15% nữa), bá khí nhặt được ít hơn, bảo hiểm không dùng được; có bảng xếp hạng riêng,
            kèm tỉnh xa nhất đã tới.
          </>,
          <>
            <B>💠 Bá khí</B> trong Bốc Đầu: lơ lửng trên vật cản, nhảy lên chạm là +15. Thỉnh thoảng có nam châm 🧲 (hút bá khí trên màn
            hình), kính lúp 🔍 (nhìn xa hơn) và chong chóng tre 🚁 (xe bay cao, giữ tay để hạ thấp ăn bá khí, va vật cản vẫn bị tính), mỗi
            món 15 giây; khiên 🛡️ (hất văng mọi vật cản, nhưng không nhào lộn được), mưa bá khí 🌧️ (mọi vật cản biến thành 5 bá khí, mỗi
            viên +5) và x2 (điểm, bá khí gấp đôi), mỗi món 8 giây. Ăn trùng thì thời gian về lại từ đầu. Từ 700 điểm có thêm vật phẩm xấu
            (vòng đỏ, mỗi cái 5 giây; né được hoặc khiên chặn được): say xỉn 🍺 (màn hình chao, nhảy trễ; Bò húc chặn), hỏng IC 🔧 (không có
            kỹ năng, hồi chiêu đứng yên; Motul rút còn 2 giây), lốp non 🎈 (nhảy thấp 20%, không nhào lộn; Michelin chặn), phạt nguội 🚓 (bá
            khí nhặt được không tính; bảo hiểm nộp thay). Kim Anh không tặng vật phẩm xấu. Mỗi cú giữ tay nhảy cao được thêm +1 bá khí, mỗi
            cú nhào lộn +5 bá khí (+15 nếu có lốp Michelin). Xe máy cần <B>xăng</B> ⛽: thanh nhiên liệu cạn dần theo quãng đường (đầy bình
            đi được 560 điểm đường), ăn bình xăng trên đường là đầy lại; các bình cách nhau vừa đủ, ăn trượt một bình là hết xăng: bỏ 200 bá
            khí đổ đầy để chạy tiếp, không thì thua (xe đạp, xe lăn không cần xăng mà cần thể lực 🍗, nạp bằng đùi gà theo cùng cách; 2 cẳng
            không cần gì). Bị đâm thì bỏ bá khí để <B>hồi sinh</B>, chạy tiếp và bất tử 3 giây: lần đầu 150, mỗi lần sau trong cùng ván đắt
            hơn 20%. Cửa hàng bán Motul (điểm +10%), bảo hiểm (đâm không sao, hồi 25 giây), lốp Michelin (nhào lộn +20 điểm và +15 bá khí),
            Bò húc (120 bá khí: không gặp đinh, câu đố Kim Anh dễ hơn: 10 giây, câu đố màu 3 lựa chọn, cốc trộn chậm hơn 30%) , Monster (140
            bá khí: nhìn xa hơn, sương mù mờ một nửa), Đèn trợ sáng giá rẻ (85 bá khí: tự bật 5 giây khi sương mù, 10 giây khi trời tối; đi
            R 1250 GS thì không bật và không bị trừ), Nỏ cao su 🏹 (668 bá khí: xuất phát bị kéo căng rồi phóng thẳng về trước 300–600 điểm,
            phá tan mọi vật cản trên đường, mỗi cái +5 bá khí, và hút hết bá khí lơ lửng vào người), Khế ước quỷ dữ (888 bá khí: không còn
            vật phẩm tốt nào, kể cả quà Kim Anh (vật phẩm xấu vẫn có), nhưng điểm x2, bá khí x1,5, hồi sinh đắt hơn 30%); bật “Mang theo”
            thì mỗi ván tốn 1 cái. Xe <B>Exciter</B> mở bằng 8.386 bá khí (cần đăng nhập, dùng được 15 ngày, hết hạn thì mở lại) và được bắt
            chó ven đường để kiếm thêm; xe <B>R 1250 GS</B> mở bằng 3.836 bá khí (không cần đăng nhập), đèn của nó soi sáng hết màn đêm
            trong 10 giây. Mỗi ngày bấm <B>Điểm danh</B> ở màn chọn xe nhận thêm 500 bá khí. Đăng nhập thì bá khí lưu vào tài khoản, không
            thì lưu trên máy.
          </>,
          <>
            <B>🐺 Ma sói</B> (4–16 người, ngồi cùng nhau): chủ phòng chọn có quản trò thật hay để app tự dẫn, rồi bấm <B>Chia vai</B>. Giữ
            ngón tay lên thẻ để xem vai.
          </>,
          <>
            Ma sói, ban đêm: ai cũng chọn một người rồi bấm <B>Xác nhận</B>, sau đó đọc kết quả và bấm <B>Đã xem</B>. Ai cũng bấm như nhau
            nên không lộ vai. Ban ngày: thảo luận 45 giây rồi bỏ phiếu công khai.
          </>,
        ],
      },
    ],
  },
];
