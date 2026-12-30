/** ภาษาไทยไม่มีช่องว่างระหว่างคำ เบราว์เซอร์จึงตัดกลางคำได้ ให้ขึ้นบรรทัดใหม่ที่ช่องว่างก่อน */
export default function Phrases({ text }) {
  return text.split(/\s+/).flatMap((part, i) => [i > 0 && " ", <span className="phrase" key={i}>{part}</span>]);
}
