import { readPhoto } from './photos';
import { CCCD, tidyText } from './rules';

export const READER_URL = 'ws://127.0.0.1:8765';
const START_MESSAGE = { action: 'read' };
const RETRY_AFTER = 3000;
const KEYS = {
  cccd: ['cccd', 'idNumber', 'citizenId', 'soCccd'],
  name: ['name', 'fullName', 'hoTen'],
  dob: ['dob', 'dateOfBirth', 'birthday', 'ngaySinh'],
  gender: ['gender', 'sex', 'gioiTinh'],
  address: ['address', 'residence', 'placeOfResidence', 'diaChi'],
  photo: ['photo', 'faceImage', 'portrait', 'image', 'anh'],
};

export const SAMPLE_CARD = { cccd: '046095120345', name: 'Trần Minh Khang', dob: '1995-08-17', gender: 'Nam', address: 'Phường Thuận Hóa, TP Huế', photo: 45 };

function isoDate(text) {
  const value = String(text ?? '').trim();
  const [, d, m, y] = value.match(/^(\d{2})[/.-]?(\d{2})[/.-]?(\d{4})$/) ?? [];
  const iso = y ? `${y}-${m}-${d}` : value.slice(0, 10);
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : '';
}
function genderOf(text) {
  const value = String(text ?? '').trim().normalize().toLowerCase();
  if (['nam', 'm', 'male'].includes(value)) return 'Nam';
  return ['nữ', 'nu', 'f', 'female'].includes(value) ? 'Nữ' : '';
}

function toCard({ cccd, name, dob, gender, address }) {
  const card = { cccd: tidyText(cccd), name: tidyText(name), dob: isoDate(dob), gender: genderOf(gender), address: tidyText(address), photo: null };
  return CCCD.test(card.cccd) && card.name ? card : null;
}

export function parseQr(text) {
  const [cccd, , name, dob, gender, address] = text.trim().split('|');
  return toCard({ cccd, name, dob, gender, address });
}

async function chipPhoto(value) {
  if (!value) return null;
  try {
    const bytes = Uint8Array.from(window.atob(String(value).replace(/^data:[^,]*,/, '').replace(/\s/g, '')), (c) => c.charCodeAt(0));
    const type = bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
    return await readPhoto(new File([bytes], 'chip', { type }));
  } catch { return null; }
}

export function listenReader({ onStatus, onCard, onError }) {
  let socket;
  let timer;
  let stopped = false;
  const connect = () => {
    socket = new WebSocket(READER_URL);
    socket.onopen = () => { onStatus(true); socket.send(JSON.stringify(START_MESSAGE)); };
    socket.onclose = () => { if (!stopped) { onStatus(false); timer = window.setTimeout(connect, RETRY_AFTER); } };
    socket.onmessage = async ({ data }) => {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (!message || typeof message !== 'object') return;
      if (message.error) { onError(); return; }
      const body = message.data ?? message;
      const raw = Object.fromEntries(Object.entries(KEYS).map(([key, names]) => [key, body[names.find((n) => body[n])]]));
      if (!raw.cccd) return;
      const card = toCard(raw);
      const photo = card && await chipPhoto(raw.photo);
      if (stopped) return;
      if (card) onCard({ ...card, photo }); else onError();
    };
  };
  connect();
  return () => { stopped = true; window.clearTimeout(timer); socket.close(); };
}
