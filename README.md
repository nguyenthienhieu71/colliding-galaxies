# Va Chạm Thiên Hà

Cho hai thiên hà lao vào nhau với 260.000 ngôi sao ngay trong trình duyệt. Rồi tua ngược thời gian, hoặc đứng trên một hành tinh mà nhìn thiên hà kia mọc lên.

**[Mở trên trình duyệt](https://nguyenthienhieu71.github.io/va-cham-thien-ha/)** · Tiếng Việt và English

![Đứng trên một hành tinh nhìn thiên hà Tiên Nữ mọc trên đường chân trời](docs/3.jpg)

## Có gì

- **Bốn cuộc gặp**: Ngân Hà và Tiên Nữ, Râu Ăng-ten, Xoáy Nước, Bánh Xe.
- **Tự dựng**: chỉnh khối lượng, tốc độ, góc nghiêng, chiều quay, rồi chép liên kết gửi cho bạn bè.
- **Tua ngược**: các ngôi sao tìm đường về chỗ cũ, hai thiên hà lành lại.
- **Sao nào của ai**: tô hai màu để thấy chúng trộn vào nhau ra sao.

| Xoáy Nước | Bánh Xe |
|---|---|
| ![](docs/1.jpg) | ![](docs/2.jpg) |

## Tính thế nào

Theo cách của Alar và Juri Toomre năm 1972: mỗi thiên hà là một khối vật chất tối nặng, còn các ngôi sao nhẹ tới mức chỉ bị kéo chứ không kéo ai. Nhờ vậy card đồ họa tính riêng được từng ngôi sao, mỗi bước là một triệu năm. Phép tính có tính thuận nghịch, nên tua ngược chỉ là đổi dấu thời gian. Máy yếu thì trang tự bớt số sao.

| Tệp | Việc |
|---|---|
| `src/physics.ts` | Lực, đường đi của hai tâm, cách xếp sao lúc đầu |
| `src/physics.test.ts` | Sao giữ quỹ đạo 1,5 tỷ năm, tua ngược về đúng chỗ, và đuôi dài chỉ mọc ra khi đĩa quay xuôi, đúng như Toomre tìm thấy |
| `src/shaders.ts`, `src/stage.ts` | Cùng phép tính đó trên card đồ họa (transform feedback), và phần vẽ |

## Chỗ nào chưa thật

- Sao không hút lẫn nhau và không có khí, nên chỗ sao mới sinh sáng lên là phỏng đoán theo lực kéo, không phải mô phỏng khí.
- Hai tâm chậm dần theo công thức ma sát động lực của Chandrasekhar, độ mạnh do tôi chọn cho hợp mắt. Mốc thời gian vì thế chỉ là gần đúng.
- "Số sao đâm trúng nhau ≈ 0" không phải kết quả mô phỏng. Ngoài đời sao cách nhau xa tới mức hầu như không ngôi nào đâm trúng ngôi nào.
- Cuộc gặp Ngân Hà và Tiên Nữ là một kịch bản, không phải dự báo. Xem [Sawala và cộng sự, 2025](https://doi.org/10.1038/s41550-025-02563-1).

## Chạy trên máy

```bash
npm install
npm run dev      # mở http://localhost:5173
npm test
npm run build    # ra thư mục dist, chỉ gồm tệp tĩnh
```

Cần Node 22.18 trở lên. Mỗi lần đẩy lên `main`, GitHub Actions chạy test, build rồi đưa lên GitHub Pages.

Phông chữ Anybody và Be Vietnam Pro theo giấy phép SIL Open Font License. Mã nguồn theo giấy phép [MIT](LICENSE).
