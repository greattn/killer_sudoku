# Killer Sudoku

Game Killer Sudoku chạy trên web, viết bằng React + TypeScript + Vite, quản lý trạng thái bằng Zustand.

## Chạy

```powershell
npm install
npm run dev
```

Mở http://localhost:5173.

| Lệnh | Tác dụng |
|---|---|
| `npm run build` | Kiểm tra kiểu và build |
| `npm run lint` | oxlint |
| `npm test` | Test bộ giải, bộ tạo đề và các bộ đề |
| `npm run generate` | Sinh lại bộ đề (mặc định 50 đề mỗi độ khó, seed 1) |
| `node scripts/calibrate.ts` | Đo nhanh kết quả từng độ khó khi chỉnh tham số |

`npm run generate -- --count 100 --seed 7 --difficulty expert` để chỉnh số lượng, seed và độ khó. Cùng seed và cùng số lượng thì luôn ra cùng bộ đề.

## Deploy

Mỗi lần push lên `main`, workflow [deploy.yml](.github/workflows/deploy.yml) chạy lint, test, build rồi đưa lên GitHub Pages: https://greattn.github.io/killer_sudoku/

Lần đầu cần bật trong repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Cấu trúc

```
src/
  puzzle/            Dữ liệu đề, không phụ thuộc React
    types.ts         Kiểu Puzzle, Cage
    grid.ts          Chỉ số ô ↔ hàng/cột/khối, danh sách ô liên quan (PEERS)
    cages.ts         Tra cứu cage theo ô, kiểm tra cấu trúc đề
    solver.ts        Bộ giải: lan truyền ràng buộc + quay lui, quy tắc 45, chấm kỹ thuật
    generator.ts     Bộ tạo đề và tham số độ khó (PROFILES)
    random.ts        Bộ sinh số ngẫu nhiên có seed
    pack.ts          Định dạng file bộ đề
    packs/           Bộ đề đã sinh: easy/medium/hard/expert/master.json
    fromApi.ts       Chuyển dữ liệu dạng API sudoku.com sang Puzzle (không dùng trong app)
  game/
    library.ts       Tải bộ đề theo độ khó (tách file, tải khi cần), chọn đề chưa chơi
    useNewGame.ts    Bắt đầu ván mới
    store.ts         Trạng thái ván chơi: điền số, ghi chú, hoàn tác/làm lại, đếm lỗi, lưu localStorage
    hooks.ts         Phím tắt và đồng hồ
    format.ts        Định dạng thời gian
  components/
    Board.tsx        Bàn cờ SVG
    cageOutline.ts   Tính đường viền nét đứt của cage
    NumberPad.tsx    Bàn phím số
    Controls.tsx     Hoàn tác, xoá, ghi chú, chơi lại
    StatusBar.tsx    Độ khó, số lỗi, thời gian
    GamePicker.tsx   Chọn độ khó, ván mới
scripts/             Script Node chạy trực tiếp file .ts (Node 24)
tests/               Test bằng node:test
```

## Bộ giải và bộ tạo đề

**Bộ giải** ([solver.ts](src/puzzle/solver.ts)) lặp các bước sau tới khi không suy thêm được gì, rồi mới đoán ở ô ít ứng viên nhất:

1. Với mỗi cage, quy hoạch động trên tập chữ số đã dùng cho biết chính xác số nào còn đặt được vào từng ô, có tính tới ứng viên của các ô khác trong cage.
2. Quy tắc 45: phần innie và outie nằm gọn trong một hàng, cột hoặc khối được thêm vào như cage ảo.
3. Naked single và hidden single.

**Bộ tạo đề** ([generator.ts](src/puzzle/generator.ts)):

1. Sinh lưới Sudoku ngẫu nhiên.
2. Chia thành các cage liền nhau, không lặp số, kích thước theo độ khó.
3. Nếu có nhiều hơn một nghiệm thì tách một ô mà hai nghiệm khác nhau ra khỏi cage của nó, lặp tới khi chỉ còn một nghiệm.
4. Chấm độ khó, không khớp thì tạo lại.

**Thang độ khó** chấm theo kỹ thuật cần dùng để giải mà không phải đoán:

| Độ khó | Kỹ thuật | Số cage |
|---|---|---|
| Dễ | Chỉ suy luận trong từng cage | Nhiều cage nhỏ (2–3 ô) |
| Trung bình | Cần quy tắc 45 | ≤ 34 |
| Khó | Cần quy tắc 45 | ≤ 29, cage tới 5 ô |
| Chuyên gia | Phải đoán, tối đa 30 lần | ≤ 30 |
| Bậc thầy | Phải đoán 10–300 lần | ≤ 25, cage tới 6 ô |

Để so sánh, ván "chuyên gia" #362 của sudoku.com rơi vào mức cần quy tắc 45, không phải đoán, 32 cage, tức là mức Trung bình theo thang này. Đây là thang tạm: bộ giải dùng ít kỹ thuật hơn người chơi giỏi, nên "phải đoán" ở đây chưa chắc là người phải đoán.

## Định dạng đề

```ts
type Puzzle = {
  id: string
  name: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  givens: number[]   // 81 số, 0 = ô trống
  cages: { cells: number[]; sum: number }[]
  solution: number[] // 81 chữ số
}
```

Ô được đánh số 0–80 theo hàng: `index = row * 9 + col`.

## Luật chơi

- Điền sai (khác đáp án) thì số hiện màu đỏ và tính một lỗi. Hoàn tác không xoá lỗi.
- Nhập số vào ô "Số ván" cạnh nút "Ván mới" để mở đúng "Ván #n" của độ khó đang chọn.
- Sai đủ 10 lần thì thua: bàn cờ bị khoá, đồng hồ dừng, có thể chơi lại ván đó hoặc chọn ván mới. Giới hạn nằm ở `MAX_MISTAKES` trong [store.ts](src/game/store.ts).

## Máy tính

Mục **Máy tính** ở cột bên phải (bấm để mở) có hai phần:

- **Phép tính nhanh:** gõ biểu thức như `45 - 12 - 7`, kết quả hiện ngay. Nút `45 -`, `90 -`, `135 -` trừ cả biểu thức đang gõ khỏi tổng của 1, 2, 3 hàng/cột/khối (quy tắc 45).
- **Tổ hợp cage:** nhập tổng và số ô (hoặc bấm "Lấy cage đang chọn") để xem mọi bộ số có thể. Bấm vào một số để đánh dấu bắt buộc có, bấm lần nữa để loại trừ. Phía dưới tóm tắt số luôn có và số không thể có.

## Phím tắt

| Phím | Tác dụng |
|---|---|
| 1–9 | Điền số |
| Shift + 1–9, Shift + click nút số | Ghi chú (hoặc điền số khi đang bật chế độ ghi chú) |
| N | Bật/tắt chế độ ghi chú |
| Mũi tên | Di chuyển ô chọn |
| Backspace, Delete, 0 | Xoá ô |
| Ctrl+Z / Ctrl+Y | Hoàn tác / làm lại |
| P | Tạm dừng / chơi tiếp (bàn cờ bị làm mờ, đồng hồ dừng) |
| Esc | Bỏ chọn |

## Lưu ý

- App chỉ dùng đề tự sinh. Ván mẫu của sudoku.com chỉ còn trong `tests/fixtures/` để kiểm tra bộ giải.
- App kiểm tra đúng sai bằng cách so với `solution` ngay trên trình duyệt. Nếu sau này có bảng xếp hạng, hãy chuyển việc kiểm tra kết quả lên server.

## Việc tiếp theo

- Chấm độ khó sát người chơi hơn: thêm kỹ thuật (quy tắc 45 trên nhiều hàng/cột, cặp/bộ ba, X-wing) và chấm theo kỹ thuật khó nhất cần dùng.
- Danh sách đề và thống kê theo độ khó (thời gian tốt nhất, số ván đã giải).
- PWA để chơi offline, sau đó đóng gói bằng Capacitor cho mobile.
