const CASE_STAGES = {
  HUKUM: ['PELAPORAN', 'PENYIDIKAN', 'PENUNTUTAN', 'PERSIDANGAN', 'PUTUSAN', 'UPAYA_HUKUM'],
  BENCANA: ['KEJADIAN', 'TANGGAP_DARURAT', 'PEMULIHAN', 'BENCANA_SELESAI'],
  KESEHATAN_PUBLIK: ['DETEKSI', 'PEMANTAUAN', 'RESPONS', 'TERKENDALI'],
};
const STATUS_ORDER = Object.values(CASE_STAGES).flat();

const STATUS_LABEL = {
  PELAPORAN: 'Pelaporan',
  PENYIDIKAN: 'Penyidikan',
  PENUNTUTAN: 'Penuntutan',
  PERSIDANGAN: 'Persidangan',
  PUTUSAN: 'Putusan',
  UPAYA_HUKUM: 'Upaya Hukum',
  KEJADIAN: 'Kejadian',
  TANGGAP_DARURAT: 'Tanggap Darurat',
  PEMULIHAN: 'Pemulihan',
  BENCANA_SELESAI: 'Selesai',
  DETEKSI: 'Deteksi',
  PEMANTAUAN: 'Pemantauan',
  RESPONS: 'Respons',
  TERKENDALI: 'Terkendali',
};

const STAGE_STATUS_LABEL = { PENDING: 'Menunggu', AKTIF: 'Berjalan', SELESAI: 'Selesai' };

module.exports = { CASE_STAGES, STATUS_ORDER, STATUS_LABEL, STAGE_STATUS_LABEL };
