import { useEffect, useRef, useState } from "react";
import { IdCard } from "lucide-react";
import { Dialog, SelectField, TextField } from "../components/Dialog";
import { CardScan } from "../components/CardScan";
import { PhotoField } from "../components/PhotoField";
import { useErrors } from "../components/useErrors";
import {
  addCandidate,
  candidateErrors,
  profileErrors,
  updateCandidate,
  useExamData,
} from "../data/examStore";

export const tidyName = (name) => name.trim().replace(/\s+/g, " ").normalize();

const EMPTY = { name: "", dob: "", gender: "", address: "", photo: null };

/**
 * Thêm thí sinh bằng cách quét CCCD, thẻ không đọc được thì nhập tay. Mở ra là chờ thẻ ngay. exams: các kỳ thi còn nhận thí sinh.
 * followCard: quét thẻ của người đã đăng ký thì chuyển sang đúng kỳ thi của người đó.
 * Quét thẻ của người đã có trong kỳ thi thì form chuyển thành cập nhật hồ sơ. onSaved(kỳ thi, thông tin, có phải cập nhật).
 */
export default function CandidateForm({
  exams,
  defaultExam,
  followCard,
  onClose,
  onSaved,
}) {
  const db = useExamData();
  const [v, set] = useState({
    ...EMPTY,
    sbd: "",
    cccd: "",
    examId: defaultExam ?? "",
  });
  const [scanning, setScanning] = useState(true);
  const [card, setCard] = useState(null); // thẻ vừa quét, null khi đang nhập tay
  const fields = useRef(null);
  const known = db.candidates.find((c) => c.cccd === v.cccd);
  const exam = exams.find((e) => e.id === v.examId);
  const reg =
    known &&
    exam &&
    db.registrations.find(
      (r) => r.examId === exam.id && r.cccd === known.cccd,
    );
  const updating = Boolean(card && reg);
  const sbd = updating ? reg.sbd : v.sbd;
  const { errors, incomplete, clear, check } = useErrors([
    sbd,
    v.name,
    v.cccd,
    v.examId,
  ]);
  // Đổi kỳ thi thì SBD và CCCD phải xét lại theo kỳ mới
  const edit = (values) => {
    clear(...Object.keys(values), ...(values.examId ? ["sbd", "cccd"] : []));
    set((old) => ({ ...old, ...values }));
  };
  // Đọc xong thẻ thì chỉ còn SBD là phải gõ
  useEffect(() => {
    if (card) fields.current.querySelector("[name=sbd]").focus();
  }, [card]);

  const fillCard = (read) => {
    const person = db.candidates.find((c) => c.cccd === read.cccd);
    const joinedExams = exams.filter((e) =>
      db.registrations.some((r) => r.examId === e.id && r.cccd === read.cccd),
    );
    const own =
      joinedExams.find((e) => e.id === v.examId) ??
      joinedExams.find((e) => e.status === "dang_dien_ra") ??
      joinedExams[0];
    edit({
      cccd: read.cccd,
      name: read.name,
      dob: read.dob || person?.dob || "",
      gender: read.gender || person?.gender || "",
      address: read.address || person?.address || "",
      photo: read.photo ?? person?.photo ?? null,
      ...(followCard && own && { examId: own.id }),
    });
    setCard(read);
    setScanning(false);
  };
  const typeCccd = (text) => {
    const cccd = text.replace(/\D/g, "").slice(0, 12);
    const match = db.candidates.find((c) => c.cccd === cccd);
    setCard(null);
    if (match)
      return edit({
        cccd,
        name: match.name,
        dob: match.dob,
        gender: match.gender,
        address: match.address,
        photo: match.photo ?? v.photo,
      });
    return edit(known || card ? { ...EMPTY, cccd } : { cccd }); // rời khỏi hồ sơ cũ thì bỏ phần đã tự điền
  };
  const submit = () => {
    const values = {
      sbd: sbd.trim(),
      name: tidyName(v.name),
      cccd: v.cccd,
      dob: v.dob,
      gender: v.gender,
      address: v.address.trim(),
      photo: v.photo,
    };
    if (updating) {
      if (!check(profileErrors(db, values))) return;
      updateCandidate(known, reg, values);
      onSaved(exam, values, true);
      return;
    }
    const found = exam
      ? candidateErrors(db, exam, {
          ...values,
          name: card && known && values.name ? known.name : values.name, // tên trên thẻ là tên đúng, sẽ ghi đè tên cũ
        })
      : {
          ...profileErrors(db, values),
          sbd: !values.sbd && "Vui lòng nhập số báo danh.",
          examId: "Vui lòng chọn kỳ thi.",
        };
    if (!check(found)) return;
    addCandidate(exam, { ...values, update: true });
    onSaved(exam, values);
  };

  const joined = reg && !card;
  const cardNote = [
    updating && `Đã có trong kỳ thi này, SBD ${reg.sbd}.`,
    !v.photo && "Thẻ chưa có ảnh kèm theo, cần tải ảnh nhận diện.",
  ]
    .filter(Boolean)
    .join(" ");
  const cccdHint = known && !card && !joined && (
    <span className="font-medium text-emerald-700 dark:text-emerald-300">
      Đã có hồ sơ của {known.name}. Đã điền sẵn họ tên
      {known.photo ? " và ảnh" : ", chưa có ảnh"}.
    </span>
  );
  return (
    <Dialog
      icon={IdCard}
      title={updating ? "Cập nhật hồ sơ thí sinh" : "Quét CCCD"}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={updating ? "Cập nhật hồ sơ" : "Thêm thí sinh"}
      incomplete={incomplete || Boolean(joined)}
    >
      <CardScan
        scanning={scanning}
        card={card}
        note={cardNote}
        onScan={setScanning}
        onCard={fillCard}
      />
      <div
        ref={fields}
        className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_15rem]"
      >
        <div className="grid content-start gap-x-5 gap-y-4 sm:grid-cols-2">
          <TextField
            label="SBD"
            name="sbd"
            required
            error={errors.sbd}
            value={sbd}
            readOnly={updating}
            maxLength={12}
            autoComplete="off"
            placeholder={`Ví dụ: ${exam?.no ?? "12"}16`}
            onChange={(e) => edit({ sbd: e.target.value })}
          />
          <TextField
            label="Số CCCD"
            required
            error={
              joined ? `${known.name} đã có trong kỳ thi này.` : errors.cccd
            }
            value={v.cccd}
            hint={cccdHint}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Đủ 12 chữ số"
            onChange={(e) => typeCccd(e.target.value)}
          />
          <TextField
            label="Họ tên thí sinh"
            required
            error={errors.name}
            value={v.name}
            readOnly={Boolean(known) && !card}
            className="sm:col-span-2"
            maxLength={70}
            autoComplete="off"
            placeholder="Ví dụ: Nguyễn Văn A"
            onChange={(e) => edit({ name: e.target.value })}
          />
          <TextField
            label="Ngày sinh"
            type="date"
            error={errors.dob}
            value={v.dob}
            max={db.date}
            onChange={(e) => edit({ dob: e.target.value })}
          />
          <SelectField
            label="Giới tính"
            error={errors.gender}
            value={v.gender}
            placeholder="Chọn giới tính"
            options={["Nam", "Nữ"].map((g) => [g, g])}
            onChange={(gender) => edit({ gender })}
          />
          <TextField
            label="Địa chỉ"
            value={v.address}
            maxLength={150}
            autoComplete="off"
            placeholder="Ví dụ: Phường Thuận Hóa, TP Huế"
            onChange={(e) => edit({ address: e.target.value })}
            className="sm:col-span-2"
          />
          <SelectField
            label="Kỳ thi"
            className="sm:col-span-2"
            required
            error={errors.examId}
            value={v.examId}
            placeholder="Chọn kỳ thi"
            options={exams.map((e) => [e.id, e.name])}
            onChange={(value) => edit({ examId: value })}
          />
        </div>
        <PhotoField
          label="Ảnh nhận diện"
          photo={v.photo}
          name={v.name}
          onChange={(photo) => edit({ photo })}
          className="max-w-[15rem]"
        />
      </div>
    </Dialog>
  );
}
