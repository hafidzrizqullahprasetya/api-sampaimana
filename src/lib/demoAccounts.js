const DEMO_PASSWORD = process.env.DEMO_ACCOUNT_PASSWORD || 'SampaimanaDemo2026!';

const DEMO_ACCOUNTS = [
  {
    role: 'SUPER_ADMIN',
    email: 'admin@demo.sampaimana.id',
    name: 'Raka Pratama',
    title: 'Redaksi Utama',
    description: 'Akses penuh meja redaksi, kelola pengguna, kategori, moderasi, koreksi, dan log audit.',
    landingPath: '/redaksi',
  },
  {
    role: 'EDITOR',
    email: 'editor@demo.sampaimana.id',
    name: 'Nadia Kusuma',
    title: 'Editor Perkara',
    description: 'Tambah & sunting kasus, verifikasi sumber berita, proses moderasi kontribusi dan koreksi.',
    landingPath: '/redaksi/moderasi',
  },
  {
    role: 'VIEWER',
    email: 'peninjau@demo.sampaimana.id',
    name: 'Bima Saputra',
    title: 'Peninjau Independen',
    description: 'Akses baca-saja meja redaksi untuk meninjau antrean perkara, sumber, dan jejak audit.',
    landingPath: '/redaksi',
  },
  {
    role: 'CONTRIBUTOR',
    email: 'kontributor@demo.sampaimana.id',
    name: 'Sari Wulandari',
    title: 'Kontributor Publik',
    description: 'Ikuti perkembangan kasus, terima notifikasi perubahan tahap, dan kirim kontribusi bukti.',
    landingPath: '/akun',
  },
];

const PUBLIC_DEMO_ACCOUNTS = DEMO_ACCOUNTS.map(({ role, email, name, title, description, landingPath }) => ({
  role,
  email,
  name,
  title,
  description,
  landingPath,
}));

const findDemoAccount = ({ role, email } = {}) => {
  if (role) return DEMO_ACCOUNTS.find((a) => a.role === String(role).toUpperCase()) ?? null;
  if (email) return DEMO_ACCOUNTS.find((a) => a.email === String(email).trim().toLowerCase()) ?? null;
  return null;
};

module.exports = {
  DEMO_PASSWORD,
  DEMO_ACCOUNTS,
  PUBLIC_DEMO_ACCOUNTS,
  findDemoAccount,
};
