const prisma = require('../lib/prisma');

exports.catatTransaksi = async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Tidak ada foto." });

    try {
        const fotoUrl = req.file.path;
        const nominal = Number(req.body.nominal) || 0;

        const hariIni = new Date();
        await prisma.transaksiHarian.create({
            data: {
                hari: hariIni.getDate(),
                bulan: hariIni.getMonth() + 1,
                tahun: hariIni.getFullYear(),
                pendapatan: req.body.tipe === 'masuk' ? nominal : 0,
                pengeluaran: req.body.tipe === 'keluar' ? nominal : 0,
                kategori: "Via Foto",
                keterangan: req.body.keterangan || "Input via foto nota",
                linkFoto: fotoUrl,
                teksNota: null
            }
        });

        res.json({ message: "Berhasil!", nominal, linkFoto: fotoUrl });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Gagal menyimpan data." });
    }
};

exports.catatManual = async (req, res) => {
    const { tipe, kategori, nominal, keterangan, tanggalInput } = req.body;
    if (!tipe || !nominal) return res.status(400).json({ error: "Tipe dan nominal wajib diisi!" });

    try {
        const waktuTransaksi = tanggalInput ? new Date(tanggalInput) : new Date();
        const dataBaru = await prisma.transaksiHarian.create({
            data: {
                hari: waktuTransaksi.getDate(),
                bulan: waktuTransaksi.getMonth() + 1,
                tahun: waktuTransaksi.getFullYear(),
                pendapatan: tipe === 'masuk' ? Number(nominal) : 0,
                pengeluaran: tipe === 'keluar' ? Number(nominal) : 0,
                kategori: kategori || "Lainnya",
                keterangan: keterangan || "Input Manual",
                linkFoto: null,
                teksNota: null
            }
        });
        res.json({ message: "Data berhasil disimpan!", data: dataBaru });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Gagal menyimpan data." });
    }
};

exports.getGrafikBulanan = async (req, res) => {
    try {
        const now = new Date();
        const data = await prisma.transaksiHarian.findMany({
            where: { bulan: now.getMonth() + 1, tahun: now.getFullYear() },
            orderBy: { hari: 'asc' }
        });
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: "Gagal mengambil data grafik." });
    }
};

exports.getSummary = async (req, res) => {
    try {
        const now = new Date();
        const agg = await prisma.transaksiHarian.aggregate({
            where: { bulan: now.getMonth() + 1, tahun: now.getFullYear() },
            _sum: { pendapatan: true, pengeluaran: true }
        });
        const totalPemasukan = agg._sum.pendapatan || 0;
        const totalPengeluaran = agg._sum.pengeluaran || 0;
        res.json({ totalPemasukan, totalPengeluaran, labaBersih: totalPemasukan - totalPengeluaran });
    } catch (error) {
        res.status(500).json({ error: "Gagal mengambil ringkasan." });
    }
};

exports.getRiwayat = async (req, res) => {
    try {
        const data = await prisma.transaksiHarian.findMany({
            orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }, { hari: 'desc' }],
            take: 50
        });
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: "Gagal mengambil riwayat." });
    }
};
