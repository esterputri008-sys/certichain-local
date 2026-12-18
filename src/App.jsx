
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
  clusterApiUrl,
} from '@solana/web3.js';

// ==========================================
// DATA AWAL
// ==========================================

const initialRice = [
  { name: 'Panda Wangi', price: 16000, note: 'Pulen, enak', photo: '02_Foto_Beras/01_Panda_Wangi.jpg' },
  { name: 'Anak Lanang', price: 16500, note: 'Pulen sedang', photo: '02_Foto_Beras/02_Anak_Lanang.jpg' },
  { name: 'Ketan Super', price: 25000, note: 'Beras ketan', photo: '02_Foto_Beras/03_Ketan_Super.jpg' },
  { name: 'Spesial', price: 17000, note: 'Pulen, enak', photo: '02_Foto_Beras/04_Spesial.jpg' },
  { name: 'Lele Super', price: 15000, note: 'Pulen', photo: '02_Foto_Beras/05_Lele_Super.jpg' },
  { name: 'Elang Jawa', price: 16500, note: 'Pulen', photo: '02_Foto_Beras/06_Elang_Jawa.jpg' },
  { name: '99', price: 15000, note: 'Pulen', photo: '02_Foto_Beras/07_99.jpg' },
  { name: 'Stroberi', price: 15500, note: 'Pulen', photo: '02_Foto_Beras/08_Stroberi.jpg' },
  { name: 'Jangkar', price: 14500, note: 'Pulen', photo: '02_Foto_Beras/09_Jangkar.jpg' },
  { name: 'Jempol', price: 15500, note: 'Pulen', photo: '02_Foto_Beras/10_Jempol.jpg' },
];

const menus = [
  'Dashboard',
  'Registrasi Produk',
  'AI Verification',
  'Pengetahuan Lokal',
  'Verifikasi Komunitas',
  'Blockchain Registry',
  'QR Verification',
  'Dokumentasi Penelitian',
  'Produsen / UMKM',
  'Konsumen / Verifikator',
];

const initialKnowledge = [
  { indicator: 'Keutuhan butir beras', description: 'Mengamati perbandingan butir utuh dan patah', method: 'Pengamatan visual' },
  { indicator: 'Warna beras', description: 'Mengamati keseragaman warna dan perubahan warna', method: 'Pengamatan visual' },
  { indicator: 'Tekstur beras', description: 'Pengalaman lokal mengenali tekstur melalui butiran beras', method: 'Pengamatan langsung' },
  { indicator: 'Aroma beras', description: 'Mengenali aroma khas beras', method: 'Pengamatan inderawi' },
  { indicator: 'Kondisi penyimpanan', description: 'Memperhatikan kelembapan dan lama penyimpanan', method: 'Pemeriksaan kondisi' },
];

const shopPhotos = [
  { title: 'Dokumentasi Karung Beras', photo: '/images/01_Foto_Toko/Beras_karung.jpg' },
  { title: 'Dokumentasi Jenis Beras', photo: '/images/01_Foto_Toko/Semua_jenis_beras.jpg' },
  { title: 'Dokumentasi Toko', photo: '/images/01_Foto_Toko/Toko_beras.jpg' },
];

// ==========================================
// MASTER DATA DROPDOWN
// ==========================================

const MASTER_ORIGINS = [
  'Semarang',
  'Surabaya',
  'Pekalongan',
  'Jakarta',
  'Yogyakarta',
];

const MASTER_PRICES = Array.from(
  { length: 16 },
  (_, index) => (15000 + index * 1000).toString()
);

// Nama orang yang melakukan pengamatan/pemeriksaan.
const MASTER_OBSERVERS = [
  'Laila',
  'Ester',
  'Arif',
  'Dina',
];

// Nama indikator pengamatan beras.
const MASTER_INDICATORS = [
  'Keutuhan butir beras',
  'Warna beras',
  'Tekstur beras',
  'Aroma beras',
  'Kondisi penyimpanan',
];

const MASTER_BUSINESSES = [
  'Agen Beras Dua Saudara',
  'Penggilingan Padi Sumber Rejeki',
  'Toko Beras Mitra Pangan',
];

const defaultBusinesses = [];

const AGEN_ADDRESS = 'Jl. Dempel Kidul Raya No. 35, Semarang';

const formatPrice = (value) =>
  'Rp' + Number(value || 0).toLocaleString('id-ID');

const SOLANA_NETWORK = 'devnet';
const SOLANA_RPC = clusterApiUrl(SOLANA_NETWORK);
const PAYMENT_RECEIVER = '8HiMAGtfttoU6rVEALpzWEGo27XMABrKahkL9jfXnXaa';
const PAYMENT_AMOUNT_SOL = 0.01;

function getPhantomProvider() {
  if (typeof window === 'undefined') return null;

  const provider = window.phantom?.solana ||
    (window.solana?.isPhantom ? window.solana : null);

  return provider?.isPhantom ? provider : null;
}

function makeId(prefix = 'CC') {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function getLocalDate() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value && typeof value === 'object') {
    return Object.keys(value).sort().reduce((result, key) => {
      result[key] = canonicalize(value[key]);
      return result;
    }, {});
  }

  return value;
}

async function createSHA256(data) {
  if (!window.crypto?.subtle) {
    throw new Error('SHA-256 membutuhkan localhost atau HTTPS.');
  }

  const content = JSON.stringify(canonicalize(data));
  const encoded = new TextEncoder().encode(content);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

// Hash berdasarkan isi file, bukan nama file.
async function createFileSHA256(file) {
  if (!window.crypto?.subtle) {
    throw new Error('SHA-256 membutuhkan localhost atau HTTPS.');
  }

  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch (error) {
      console.error(`Gagal membaca ${key}:`, error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Gagal menyimpan ${key}:`, error);
      window.alert('Penyimpanan browser gagal. Periksa kapasitas Local Storage.');
    }
  }, [key, value]);

  return [value, setValue];
}

// ==========================================
// KOMPONEN BANTU
// ==========================================

function Field({ label, children }) {
  return (
    <label className="cc-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Panel({ title, description, children }) {
  return (
    <section className="panel cc-panel">
      <div className="cc-panel-heading">
        <h3>{title}</h3>
        {description && <p className="muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children = 'Belum ada data.' }) {
  return <div className="empty">{children}</div>;
}

function PhotoCard({ title, photo }) {
  const [failed, setFailed] = useState(false);

  return (
    <article className="rice-card">
      <div className="rice-image">
        {failed ? (
          <div className="muted">Foto tidak ditemukan</div>
        ) : (
          <img src={photo} alt={title} onError={() => setFailed(true)} />
        )}
      </div>
      <h4>{title}</h4>
    </article>
  );
}

// ==========================================
// APLIKASI
// ==========================================

export default function App() {
  const [activeMenu, setActiveMenu] = useState('Dashboard');

  const [rices] = usePersistentState('certichain-rices', initialRice);
  const [products, setProducts] = usePersistentState('certichain-products', []);
  const [knowledge, setKnowledge] = usePersistentState('certichain-knowledge', initialKnowledge);
  const [validations, setValidations] = usePersistentState('certichain-validations', []);
  const [blockchain, setBlockchain] = usePersistentState('certichain-blockchain', []);
  const [documents, setDocuments] = usePersistentState('certichain-documents', []);
  const [businesses, setBusinesses] = usePersistentState('certichain-businesses', defaultBusinesses);

  // Hapus hanya entri lama yang keliru memakai "Laila"
  // sebagai nama indikator. Entri lainnya tetap dipertahankan.
  useEffect(() => {
    setKnowledge((current) => {
      const filtered = current.filter(
        (item) => item.indicator?.trim().toLowerCase() !== 'laila'
      );

      return filtered.length === current.length ? current : filtered;
    });
  }, [setKnowledge]);

  const [registration, setRegistration] = useState({
    name: '',
    variety: '',
    origin: '',
    supplier: '',
    date: getLocalDate(),
    quantity: '',
    buyPrice: '',
    sellPrice: '',
    note: '',
  });

  const [knowledgeForm, setKnowledgeForm] = useState({
    observer: '',
    indicator: '',
    description: '',
    method: 'Pengamatan visual',
  });

  const [communityForm, setCommunityForm] = useState({
    productId: '',
    validator: '',
    result: 'Menunggu pemeriksaan',
    note: '',
  });

  const [businessForm, setBusinessForm] = useState({
    name: '',
    type: 'Produsen',
    address: '',
    contact: '',
  });

  const [consumerCode, setConsumerCode] = useState('');
  const [consumerResult, setConsumerResult] = useState(null);
  const [aiFile, setAiFile] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiSelectedFile, setAiSelectedFile] = useState(null);
  const [registrationFile, setRegistrationFile] = useState(null);
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentType, setDocumentType] = useState('Foto wawancara');

  const [qrCodes, setQrCodes] = useState({});
  const [integrityChecks, setIntegrityChecks] = useState({});
  const [checkingHash, setCheckingHash] = useState('');

  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [walletStatus, setWalletStatus] = useState('Belum terhubung');

  const [paymentSending, setPaymentSending] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentSignature, setPaymentSignature] = useState('');

  const [payments, setPayments] = usePersistentState(
    'certichain-solana-payments',
    []
  );

  // QR Code otomatis untuk setiap batch.
  useEffect(() => {
    let cancelled = false;

    async function generateQRCodes() {
      try {
        const entries = await Promise.all(products.map(async (product) => {
          const url =
            `${window.location.origin}${window.location.pathname}` +
            `?batch=${encodeURIComponent(product.id)}`;

          const image = await QRCode.toDataURL(url, {
            width: 220,
            margin: 2,
            errorCorrectionLevel: 'H',
          });

          return [product.id, image];
        }));

        if (!cancelled) setQrCodes(Object.fromEntries(entries));
      } catch (error) {
        console.error('Gagal membuat QR:', error);
      }
    }

    generateQRCodes();
    return () => {
      cancelled = true;
    };
  }, [products]);

  // Buka data batch jika URL memiliki parameter ?batch=
  useEffect(() => {
    const batchId = new URLSearchParams(window.location.search).get('batch');
    if (!batchId) return;

    setActiveMenu('QR Verification');
    setConsumerCode(batchId);

    const found = products.find(
      (product) => product.id.toLowerCase() === batchId.toLowerCase()
    );

    if (found) setConsumerResult(found);
    else if (products.length > 0) setConsumerResult(false);
  }, [products]);

  // ==========================================
  // REGISTRASI PRODUK
  // ==========================================

  async function registerProduct(event) {
    event.preventDefault();

    const name = registration.name.trim();
    const quantity = registration.quantity === '' ? '' : Number(registration.quantity);
    const buyPrice = registration.buyPrice === '' ? '' : Number(registration.buyPrice);
    const sellPrice = registration.sellPrice === '' ? '' : Number(registration.sellPrice);

    if (!name) return window.alert('Nama produk wajib dipilih.');
    if (!registration.origin) return window.alert('Asal daerah wajib dipilih.');
    if (!registration.supplier) return window.alert('Nama usaha/pemasok wajib dipilih.');
    if (!buyPrice) return window.alert('Harga beli wajib dipilih.');
    if (!sellPrice) return window.alert('Harga jual wajib dipilih.');

    if (!registrationFile) {
      return window.alert('Foto sampel wajib diunggah untuk registrasi.');
    }

    if (!registrationFile.type.startsWith('image/')) {
      return window.alert('File yang diunggah harus berupa gambar.');
    }

    if (quantity !== '' && (!Number.isFinite(quantity) || quantity <= 0)) {
      return window.alert('Berat harus lebih dari 0.');
    }

    if (buyPrice !== '' && (!Number.isFinite(buyPrice) || buyPrice < 0)) {
      return window.alert('Harga beli tidak valid.');
    }

    if (sellPrice !== '' && (!Number.isFinite(sellPrice) || sellPrice < 0)) {
      return window.alert('Harga jual tidak valid.');
    }

    try {
      const imageHash = await createFileSHA256(registrationFile);

      const duplicateImage = products.some(
        (item) => item.imageHash === imageHash
      );

      if (duplicateImage) {
        return window.alert(
          'Foto ini sudah terdaftar pada batch lain. Gunakan foto sampel yang berbeda.'
        );
      }

      const product = {
        ...registration,
        name,
        variety: registration.variety.trim(),
        origin: registration.origin.trim(),
        supplier: registration.supplier.trim(),
        quantity,
        buyPrice,
        sellPrice,
        note: registration.note.trim(),
        id: makeId(),
        status: 'Terdaftar',
        createdAt: new Date().toLocaleString('id-ID'),
        imageHash,
        imageName: registrationFile.name,
      };

      await createBlockchainRecord(product);
      setProducts((current) => [product, ...current]);

      setRegistration({
        name: '',
        variety: '',
        origin: '',
        supplier: '',
        date: getLocalDate(),
        quantity: '',
        buyPrice: '',
        sellPrice: '',
        note: '',
      });

      setRegistrationFile(null);

      const fileInput = document.getElementById('registration-image');
      if (fileInput) fileInput.value = '';

      window.alert('Produk dan hash foto berhasil didaftarkan.');
    } catch (error) {
      window.alert(error.message || 'Gagal mendaftarkan produk dan membuat hash.');
    }
  }

  // ==========================================
  // PENGETAHUAN LOKAL
  // ==========================================

  function addKnowledge(event) {
    event.preventDefault();

    const observer = knowledgeForm.observer.trim();
    const indicator = knowledgeForm.indicator.trim();
    const description = knowledgeForm.description.trim();

    if (!observer || !indicator || !description) {
      return window.alert('Nama pengamat, indikator, dan deskripsi wajib diisi.');
    }

    const duplicate = knowledge.some(
      (item) =>
        item.indicator?.toLowerCase() === indicator.toLowerCase() &&
        item.observer?.toLowerCase() === observer.toLowerCase()
    );

    if (duplicate) {
      return window.alert(
        'Pengamat tersebut sudah memiliki catatan untuk indikator ini.'
      );
    }

    setKnowledge((current) => [
      ...current,
      {
        ...knowledgeForm,
        observer,
        indicator,
        description,
        id: makeId('KNOW'),
      },
    ]);

    setKnowledgeForm({
      observer: '',
      indicator: '',
      description: '',
      method: 'Pengamatan visual',
    });
  }

  // ==========================================
  // VERIFIKASI KOMUNITAS
  // ==========================================

  function addValidation(event) {
    event.preventDefault();

    const product = products.find(
      (item) => item.id === communityForm.productId
    );

    if (!product) {
      return window.alert('Pilih produk terlebih dahulu.');
    }

    if (!communityForm.validator.trim()) {
      return window.alert('Nama pemeriksa wajib diisi.');
    }

    setValidations((current) => [{
      ...communityForm,
      validator: communityForm.validator.trim(),
      note: communityForm.note.trim(),
      id: makeId('VAL'),
      productName: product.name,
      date: new Date().toLocaleString('id-ID'),
    }, ...current]);

    setCommunityForm({
      productId: '',
      validator: '',
      result: 'Menunggu pemeriksaan',
      note: '',
    });
  }

  // ==========================================
  // PRODUSEN / UMKM
  // ==========================================

  function addBusiness(event) {
    event.preventDefault();

    const name = businessForm.name.trim();
    const address = businessForm.address.trim();

    if (!name) {
      return window.alert('Nama usaha wajib dipilih.');
    }

    const duplicate = businesses.some((item) =>
      item.name.trim().toLowerCase() === name.toLowerCase() &&
      item.address.trim().toLowerCase() === address.toLowerCase()
    );

    if (duplicate) {
      return window.alert('Usaha dengan nama dan alamat tersebut sudah terdaftar.');
    }

    setBusinesses((current) => [...current, {
      ...businessForm,
      id: makeId('BUS'),
      name,
      address,
      contact: businessForm.contact.trim(),
    }]);

    setBusinessForm({
      name: '',
      type: 'Produsen',
      address: '',
      contact: '',
    });
  }

  // ==========================================
  // DOKUMENTASI PENELITIAN
  // ==========================================

  function addDocument(event) {
    event.preventDefault();

    const title = documentTitle.trim();

    if (!title) {
      return window.alert('Nama dokumentasi wajib diisi.');
    }

    setDocuments((current) => [{
      id: makeId('DOC'),
      title,
      type: documentType,
      date: new Date().toLocaleString('id-ID'),
    }, ...current]);

    setDocumentTitle('');
  }

  // ==========================================
  // PEMERIKSAAN FOTO BERDASARKAN HASH
  // ==========================================

  async function runAI() {
    if (!aiSelectedFile) {
      return window.alert('Pilih foto sampel terlebih dahulu.');
    }

    if (!aiSelectedFile.type.startsWith('image/')) {
      return window.alert('File yang dipilih harus berupa gambar.');
    }

    try {
      const uploadedHash = await createFileSHA256(aiSelectedFile);

      const matchedProduct = products.find(
        (product) =>
          product.imageHash && product.imageHash === uploadedHash
      );

      if (!matchedProduct) {
        setAiResult(
          `DITOLAK. Foto "${aiSelectedFile.name}" tidak cocok dengan foto yang pernah didaftarkan. Nama file yang sama tidak dianggap sebagai bukti keaslian.`
        );
        return;
      }

      setAiResult(
        `TERVERIFIKASI. Isi file foto cocok dengan foto yang didaftarkan pada batch "${matchedProduct.name}" dengan ID ${matchedProduct.id}. Pemeriksaan ini menggunakan hash SHA-256, bukan analisis AI visual.`
      );
    } catch (error) {
      window.alert(error.message || 'Gagal memeriksa foto.');
    }
  }

  // ==========================================
  // BLOCKCHAIN SIMULASI SHA-256
  // ==========================================

  async function createBlockchainRecord(product) {
    const snapshot = JSON.parse(JSON.stringify(product));
    const hash = await createSHA256(snapshot);

    const record = {
      id: makeId('TX'),
      product: product.name,
      productId: product.id,
      date: new Date().toLocaleString('id-ID'),
      snapshot,
      hash,
      status: 'Hash SHA-256 tercatat',
    };

    setBlockchain((current) => [record, ...current]);
    return record;
  }

  async function verifyIntegrity(record) {
    setCheckingHash(record.id);

    try {
      const currentProduct = products.find(
        (product) => product.id === record.productId
      );

      if (!currentProduct) {
        setIntegrityChecks((current) => ({
          ...current,
          [record.id]: 'Produk tidak ditemukan',
        }));
        return;
      }

      const currentHash = await createSHA256(currentProduct);

      setIntegrityChecks((current) => ({
        ...current,
        [record.id]:
          currentHash === record.hash
            ? 'Data sesuai snapshot'
            : 'Data berubah setelah snapshot',
      }));
    } catch (error) {
      window.alert(error.message || 'Gagal memeriksa integritas.');
    } finally {
      setCheckingHash('');
    }
  }

  // ==========================================
  // PHANTOM WALLET
  // ==========================================

  useEffect(() => {
    const provider = getPhantomProvider();

    if (!provider) {
      setWalletStatus('Phantom belum terdeteksi');
      return;
    }

    const handleConnect = (publicKey) => {
      const address = publicKey?.toString?.() || '';
      setWalletAddress(address);
      setWalletStatus(address ? 'Wallet terhubung' : 'Belum terhubung');
    };

    const handleDisconnect = () => {
      setWalletAddress('');
      setWalletStatus('Wallet terputus');
    };

    const handleAccountChanged = (publicKey) => {
      if (publicKey) handleConnect(publicKey);
      else handleDisconnect();
    };

    provider.on('connect', handleConnect);
    provider.on('disconnect', handleDisconnect);
    provider.on('accountChanged', handleAccountChanged);

    if (provider.isConnected && provider.publicKey) {
      handleConnect(provider.publicKey);
    }

    return () => {
      provider.removeListener?.('connect', handleConnect);
      provider.removeListener?.('disconnect', handleDisconnect);
      provider.removeListener?.('accountChanged', handleAccountChanged);
    };
  }, []);

  async function connectPhantom() {
    const provider = getPhantomProvider();

    if (!provider) {
      setWalletStatus('Phantom belum terpasang');
      window.alert('Phantom Wallet tidak ditemukan. Silakan pasang ekstensi Phantom.');
      return;
    }

    try {
      setWalletConnecting(true);
      const response = await provider.connect();
      const address = response.publicKey.toString();

      setWalletAddress(address);
      setWalletStatus('Wallet terhubung');
      setPaymentError('');
    } catch (error) {
      console.error(error);
      setWalletStatus('Gagal menghubungkan wallet');
    } finally {
      setWalletConnecting(false);
    }
  }

  async function disconnectPhantom() {
    const provider = getPhantomProvider();
    if (!provider) return;

    try {
      await provider.disconnect();
      setWalletAddress('');
      setWalletStatus('Wallet terputus');
    } catch (error) {
      console.error(error);
    }
  }

  function shortenWallet(address) {
    if (!address) return '';
    return address.slice(0, 4) + '...' + address.slice(-4);
  }

  async function payWithPhantom() {
    const provider = getPhantomProvider();

    if (!provider) {
      setPaymentError('Phantom Wallet belum terpasang.');
      return;
    }

    if (!walletAddress || !provider.isConnected) {
      setPaymentError('Hubungkan Phantom Wallet terlebih dahulu.');
      return;
    }

    try {
      setPaymentSending(true);
      setPaymentStatus('Menyiapkan transaksi Devnet...');
      setPaymentError('');
      setPaymentSignature('');

      const sender = new PublicKey(walletAddress);
      const receiver = new PublicKey(PAYMENT_RECEIVER);
      const connection = new Connection(SOLANA_RPC, 'confirmed');

      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash('confirmed');

      const transaction = new Transaction({
        feePayer: sender,
        recentBlockhash: blockhash,
      }).add(
        SystemProgram.transfer({
          fromPubkey: sender,
          toPubkey: receiver,
          lamports: Math.round(PAYMENT_AMOUNT_SOL * LAMPORTS_PER_SOL),
        })
      );

      setPaymentStatus('Menunggu persetujuan Phantom...');

      const response = await provider.signAndSendTransaction(transaction);
      const signature = typeof response === 'string'
        ? response
        : response?.signature;

      if (!signature) {
        throw new Error('Signature transaksi tidak ditemukan.');
      }

      setPaymentSignature(signature);
      setPaymentStatus('Menunggu konfirmasi Solana...');

      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        throw new Error('Transaksi gagal dikonfirmasi.');
      }

      const record = {
        id: makeId('SOL'),
        wallet: walletAddress,
        receiver: PAYMENT_RECEIVER,
        amount: PAYMENT_AMOUNT_SOL,
        network: SOLANA_NETWORK,
        signature,
        date: new Date().toLocaleString('id-ID'),
        status: 'Berhasil',
      };

      setPayments((current) => [record, ...current]);
      setPaymentStatus('Pembayaran berhasil dikonfirmasi!');
    } catch (error) {
      console.error('Solana payment error:', error);
      setPaymentError(error?.message || 'Pembayaran gagal.');
      setPaymentStatus('');
    } finally {
      setPaymentSending(false);
    }
  }

  // ==========================================
  // VERIFIKASI KONSUMEN
  // ==========================================

  function verifyConsumer() {
    const code = consumerCode.trim();

    if (!code) {
      setConsumerResult(null);
      return window.alert('Masukkan ID batch terlebih dahulu.');
    }

    const found = products.find(
      (product) => product.id.toLowerCase() === code.toLowerCase()
    );

    setConsumerResult(found || false);
  }

  // ==========================================
  // DASHBOARD
  // ==========================================

  function renderDashboard() {
    return (
      <>
        <section className="welcome">
          <h2>Agen Beras Dua Saudara</h2>
          <p>Sistem dokumentasi dan verifikasi kualitas beras lokal Semarang.</p>
        </section>

        <section className="stats">
          <div className="stat-card">
            <p>Total Varietas Beras</p>
            <h3>{rices.length}</h3>
          </div>
          <div className="stat-card">
            <p>Batch Terdaftar</p>
            <h3>{products.length}</h3>
          </div>
          <div className="stat-card">
            <p>Validasi Komunitas</p>
            <h3>{validations.length}</h3>
          </div>
          <div className="stat-card">
            <p>Catatan Registry</p>
            <h3>{blockchain.length}</h3>
          </div>
        </section>

        <Panel
          title="Daftar Produk Beras"
          description="Informasi harga dan jenis produk beras."
        >
          <div className="rice-grid">
            {rices.map((rice) => (
              <article className="rice-card" key={rice.name}>
                <div className="rice-image">
                  <img src={`/images/${rice.photo}`} alt={rice.name} />
                </div>
                <h4>{rice.name}</h4>
                <div className="price">{formatPrice(rice.price)}/kg</div>
                <div className="muted">{rice.note}</div>
                <span className="status">Produk terdaftar</span>
              </article>
            ))}
          </div>
        </Panel>

        <Panel title="Dokumentasi Agen Beras Dua Saudara">
          <div className="rice-grid">
            {shopPhotos.map((photo) => (
              <PhotoCard key={photo.photo} {...photo} />
            ))}
          </div>
        </Panel>

        <Panel title="Aktivitas Sistem">
          <div className="cc-summary-list">
            <div>Produk terdaftar <strong>{products.length}</strong></div>
            <div>Dokumentasi penelitian <strong>{documents.length}</strong></div>
            <div>Data komunitas <strong>{validations.length}</strong></div>
            <div>Data simulasi registry <strong>{blockchain.length}</strong></div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // REGISTRASI PRODUK
  // ==========================================

  function renderRegistration() {
    return (
      <>
        <Panel
          title="Form Registrasi Produk"
          description="Masukkan data batch beras yang diterima agen."
        >
          <form onSubmit={registerProduct} className="cc-form">
            <div className="cc-form-grid">
              <Field label="Nama Produk *">
                <select
                  required
                  value={registration.name}
                  onChange={(e) =>
                    setRegistration({
                      ...registration,
                      name: e.target.value,
                      variety: e.target.value,
                    })
                  }
                >
                  <option value="">Pilih nama produk dari Dashboard</option>
                  {rices.map((rice) => (
                    <option key={rice.name} value={rice.name}>{rice.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Jenis / Varietas Beras *">
                <select
                  required
                  value={registration.variety}
                  onChange={(e) =>
                    setRegistration({ ...registration, variety: e.target.value })
                  }
                >
                  <option value="">Pilih jenis / varietas</option>
                  {rices.map((rice) => (
                    <option key={rice.name} value={rice.name}>{rice.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Asal Daerah *">
                <select
                  required
                  value={registration.origin}
                  onChange={(e) =>
                    setRegistration({ ...registration, origin: e.target.value })
                  }
                >
                  <option value="">Pilih asal daerah</option>
                  {MASTER_ORIGINS.map((origin) => (
                    <option key={origin} value={origin}>{origin}</option>
                  ))}
                </select>
              </Field>

              <Field label="Nama Usaha / Pemasok *">
                <select
                  required
                  value={registration.supplier}
                  onChange={(e) =>
                    setRegistration({ ...registration, supplier: e.target.value })
                  }
                >
                  <option value="">Pilih nama usaha</option>
                  {MASTER_BUSINESSES.map((business) => (
                    <option key={business} value={business}>{business}</option>
                  ))}
                </select>
              </Field>

              <Field label="Tanggal Penerimaan">
                <input
                  type="date"
                  value={registration.date}
                  onChange={(e) =>
                    setRegistration({ ...registration, date: e.target.value })
                  }
                />
              </Field>

              <Field label="Jumlah / Berat (kg)">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={registration.quantity}
                  onChange={(e) =>
                    setRegistration({ ...registration, quantity: e.target.value })
                  }
                />
              </Field>

              <Field label="Harga Beli per kg (Rp) *">
                <select
                  required
                  value={registration.buyPrice}
                  onChange={(e) =>
                    setRegistration({ ...registration, buyPrice: e.target.value })
                  }
                >
                  <option value="">Pilih harga beli</option>
                  {MASTER_PRICES.map((price) => (
                    <option key={price} value={price}>{formatPrice(price)}</option>
                  ))}
                </select>
              </Field>

              <Field label="Harga Jual per kg (Rp) *">
                <select
                  required
                  value={registration.sellPrice}
                  onChange={(e) =>
                    setRegistration({ ...registration, sellPrice: e.target.value })
                  }
                >
                  <option value="">Pilih harga jual</option>
                  {MASTER_PRICES.map((price) => (
                    <option key={price} value={price}>{formatPrice(price)}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Foto Sampel Beras *">
              <input
                id="registration-image"
                type="file"
                accept="image/*"
                required
                onChange={(e) =>
                  setRegistrationFile(e.target.files?.[0] || null)
                }
              />
            </Field>

            {registrationFile && (
              <p className="muted">
                Foto dipilih: {registrationFile.name}
              </p>
            )}

            <Field label="Catatan Ciri-ciri / Kondisi Beras">
              <textarea
                rows="3"
                value={registration.note}
                onChange={(e) =>
                  setRegistration({ ...registration, note: e.target.value })
                }
              />
            </Field>

            <button className="cc-primary-button" type="submit">
              + Daftarkan Produk
            </button>
          </form>
        </Panel>

        <Panel title="Produk yang Sudah Didaftarkan">
          {products.length === 0 ? (
            <Empty>Belum ada batch produk.</Empty>
          ) : (
            <div className="cc-table-wrap">
              <table className="cc-table">
                <thead>
                  <tr>
                    <th>ID Batch</th>
                    <th>Nama Produk</th>
                    <th>Asal</th>
                    <th>Jumlah</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>{product.id}</td>
                      <td>{product.name}</td>
                      <td>{product.origin || '-'}</td>
                      <td>{product.quantity || '-'} kg</td>
                      <td><span className="status">{product.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // AI VERIFICATION
  // ==========================================

  function renderAI() {
    return (
      <>
        <Panel
          title="AI Verification"
          description="Pemeriksaan identitas foto sampel yang sudah didaftarkan."
        >
          <div className="cc-notice">
            <strong>Catatan prototype:</strong> Pemeriksaan saat ini menggunakan
            hash SHA-256 untuk mencocokkan isi file foto dengan foto yang
            terdaftar. Modul ini belum menggunakan model AI terlatih dan tidak
            membuktikan varietas, keaslian fisik, maupun asal geografis beras.
          </div>

          <div className="cc-form">
            <Field label="Unggah Foto Sampel Beras">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setAiSelectedFile(file);
                  setAiFile(file?.name || '');
                  setAiResult('');
                }}
              />
            </Field>

            {aiFile && (
              <p className="muted">File dipilih: {aiFile}</p>
            )}

            <button
              type="button"
              className="cc-primary-button"
              onClick={runAI}
              disabled={!aiSelectedFile}
            >
              Periksa Keaslian Foto
            </button>

            {aiResult && <div className="cc-result">{aiResult}</div>}
          </div>
        </Panel>

        <Panel title="Dokumentasi Sampel Penelitian">
          <div className="rice-grid">
            <PhotoCard
              title="Nasi Spesial Pulen Sudah Matang"
              photo="/images/04_Foto_Sampel/Nasi_spesial_pulen_sudah_matang.JPG"
            />
          </div>
          <p className="muted">
            Foto ini merupakan dokumentasi nasi matang, bukan foto butiran beras mentah.
          </p>
        </Panel>

        <Panel title="Parameter Pengamatan Visual">
          <div className="cc-feature-grid">
            <div className="cc-feature">
              <strong>Keutuhan Butir</strong>
              <p>Pengamatan butir utuh dan patah.</p>
            </div>
            <div className="cc-feature">
              <strong>Warna Beras</strong>
              <p>Pengamatan keseragaman warna.</p>
            </div>
            <div className="cc-feature">
              <strong>Keseragaman</strong>
              <p>Pengamatan bentuk dan ukuran butir.</p>
            </div>
            <div className="cc-feature">
              <strong>Kondisi Sampel</strong>
              <p>Pengamatan visual kondisi sampel.</p>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // PENGETAHUAN LOKAL
  // ==========================================

  function renderKnowledge() {
    return (
      <>
        <Panel
          title="Pengetahuan Lokal Beras"
          description="Catatan indikator berdasarkan pengalaman dan pengamatan pelaku usaha."
        >
          <form className="cc-form" onSubmit={addKnowledge}>
            <div className="cc-form-grid">
              <Field label="Nama Pengamat *">
                <select
                  required
                  value={knowledgeForm.observer}
                  onChange={(e) =>
                    setKnowledgeForm({
                      ...knowledgeForm,
                      observer: e.target.value,
                    })
                  }
                >
                  <option value="">Pilih nama pengamat</option>
                  {MASTER_OBSERVERS.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Nama Indikator *">
                <select
                  required
                  value={knowledgeForm.indicator}
                  onChange={(e) =>
                    setKnowledgeForm({
                      ...knowledgeForm,
                      indicator: e.target.value,
                    })
                  }
                >
                  <option value="">Pilih nama indikator</option>
                  {MASTER_INDICATORS.map((indicator) => (
                    <option key={indicator} value={indicator}>{indicator}</option>
                  ))}
                </select>
              </Field>

              <Field label="Metode Pengamatan *">
                <select
                  required
                  value={knowledgeForm.method}
                  onChange={(e) =>
                    setKnowledgeForm({
                      ...knowledgeForm,
                      method: e.target.value,
                    })
                  }
                >
                  <option>Pengamatan visual</option>
                  <option>Pengamatan langsung</option>
                  <option>Pengamatan inderawi</option>
                  <option>Pemeriksaan kondisi</option>
                  <option>Dokumen pendukung</option>
                  <option>Uji laboratorium</option>
                </select>
              </Field>
            </div>

            <Field label="Deskripsi Hasil Pengamatan *">
              <textarea
                required
                rows="3"
                value={knowledgeForm.description}
                onChange={(e) =>
                  setKnowledgeForm({
                    ...knowledgeForm,
                    description: e.target.value,
                  })
                }
                placeholder="Tuliskan hasil pengamatan indikator beras..."
              />
            </Field>

            <button className="cc-primary-button" type="submit">
              + Tambah Pengetahuan Lokal
            </button>
          </form>
        </Panel>

        <Panel title="Daftar Indikator Pengetahuan Lokal">
          {knowledge.length === 0 ? (
            <Empty />
          ) : (
            <div className="cc-table-wrap">
              <table className="cc-table">
                <thead>
                  <tr>
                    <th>Nama Pengamat</th>
                    <th>Indikator</th>
                    <th>Deskripsi</th>
                    <th>Metode</th>
                  </tr>
                </thead>
                <tbody>
                  {knowledge.map((item) => (
                    <tr key={item.id || `${item.indicator}-${item.observer || 'lama'}`}>
                      <td>{item.observer || 'Data sebelumnya'}</td>
                      <td><strong>{item.indicator}</strong></td>
                      <td>{item.description}</td>
                      <td>{item.method}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // VERIFIKASI KOMUNITAS
  // ==========================================

  function renderCommunity() {
    return (
      <>
        <Panel
          title="Verifikasi Komunitas"
          description="Catat penilaian dari pelaku usaha atau anggota komunitas."
        >
          {products.length === 0 ? (
            <Empty>Daftarkan batch produk terlebih dahulu.</Empty>
          ) : (
            <form className="cc-form" onSubmit={addValidation}>
              <Field label="Pilih Produk">
                <select
                  required
                  value={communityForm.productId}
                  onChange={(e) =>
                    setCommunityForm({
                      ...communityForm,
                      productId: e.target.value,
                    })
                  }
                >
                  <option value="">Pilih batch produk</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {product.id}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="cc-form-grid">
                <Field label="Nama Pemeriksa">
                  <select
                    required
                    value={communityForm.validator}
                    onChange={(e) =>
                      setCommunityForm({
                        ...communityForm,
                        validator: e.target.value,
                      })
                    }
                  >
                    <option value="">Pilih nama pemeriksa</option>
                    {MASTER_OBSERVERS.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Hasil Penilaian">
                  <select
                    value={communityForm.result}
                    onChange={(e) =>
                      setCommunityForm({
                        ...communityForm,
                        result: e.target.value,
                      })
                    }
                  >
                    <option>Menunggu pemeriksaan</option>
                    <option>Sesuai pengamatan komunitas</option>
                    <option>Perlu pemeriksaan lanjutan</option>
                    <option>Tidak sesuai pengamatan</option>
                  </select>
                </Field>
              </div>

              <Field label="Catatan Pemeriksa">
                <textarea
                  rows="3"
                  value={communityForm.note}
                  onChange={(e) =>
                    setCommunityForm({
                      ...communityForm,
                      note: e.target.value,
                    })
                  }
                />
              </Field>

              <button className="cc-primary-button" type="submit">
                Simpan Hasil Verifikasi
              </button>
            </form>
          )}
        </Panel>

        <Panel title="Riwayat Verifikasi Komunitas">
          {validations.length === 0 ? (
            <Empty />
          ) : (
            validations.map((validation) => (
              <div className="cc-list-item" key={validation.id}>
                <strong>{validation.productName}</strong>
                <span>{validation.result}</span>
                <p className="muted">
                  ID Batch: {validation.productId} ·
                  Pemeriksa: {validation.validator} · {validation.date}
                </p>
                <p>{validation.note}</p>
              </div>
            ))
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // BLOCKCHAIN REGISTRY
  // ==========================================

  function renderBlockchain() {
    return (
      <Panel
        title="Blockchain Registry"
        description="Riwayat pencatatan dan pemeriksaan integritas data."
      >
        <div className="cc-notice">
          Registry ini menyimpan riwayat hash untuk pemeriksaan integritas.
          Catatan yang sudah dibuat hanya dapat dilihat dan diverifikasi,
          bukan diedit atau dihapus.
          Saat ini penyimpanan masih lokal di browser, belum blockchain publik.
        </div>

        <Panel title="Riwayat Registry">
          {blockchain.length === 0 ? (
            <Empty>Belum ada catatan registry.</Empty>
          ) : (
            blockchain.map((record) => (
              <div className="cc-list-item" key={record.id}>
                <strong>{record.product}</strong>

                <p className="muted">
                  {record.id} · Batch: {record.productId} · {record.date}
                </p>

                <div className="cc-hash">{record.hash}</div>

                <span className="status">{record.status}</span>

                <p className="muted">
                  Pemeriksaan: {integrityChecks[record.id] || 'Belum diperiksa'}
                </p>

                <button
                  type="button"
                  className="cc-secondary-button"
                  disabled={checkingHash === record.id}
                  onClick={() => verifyIntegrity(record)}
                >
                  {checkingHash === record.id
                    ? 'Memeriksa...'
                    : 'Periksa Integritas Data'}
                </button>
              </div>
            ))
          )}
        </Panel>
      </Panel>
    );
  }

  // ==========================================
  // QR VERIFICATION
  // ==========================================

  function renderQR() {
    return (
      <>
        <Panel
          title="QR Verification"
          description="Cari identitas batch menggunakan ID batch."
        >
          <div className="cc-form">
            <Field label="Masukkan ID Batch Produk">
              <input
                value={consumerCode}
                onChange={(e) => {
                  setConsumerCode(e.target.value);
                  setConsumerResult(null);
                }}
                placeholder="Contoh: CC-..."
              />
            </Field>

            <button
              type="button"
              className="cc-primary-button"
              onClick={verifyConsumer}
            >
              Periksa Produk
            </button>
          </div>

          {consumerResult === false && (
            <div className="cc-result cc-warning">
              Produk tidak ditemukan pada data lokal browser ini.
            </div>
          )}

          {consumerResult && consumerResult !== false && (
            <div className="cc-result">
              <h3>Informasi Produk</h3>
              <p><strong>{consumerResult.name}</strong></p>
              <p>ID Batch: {consumerResult.id}</p>
              <p>Jenis beras: {consumerResult.variety || 'Belum diisi'}</p>
              <p>Asal daerah: {consumerResult.origin || 'Belum diisi'}</p>
              <p>Pemasok: {consumerResult.supplier || 'Belum diisi'}</p>
              <p>Tanggal penerimaan: {consumerResult.date}</p>
              <p>Jumlah: {consumerResult.quantity || 'Belum diisi'} kg</p>
              <p>Catatan: {consumerResult.note || 'Belum diisi'}</p>
              <span className="status">Terdaftar dalam prototype</span>

              {qrCodes[consumerResult.id] && (
                <div style={{ marginTop: 18 }}>
                  <p><strong>QR Code Batch</strong></p>
                  <img
                    src={qrCodes[consumerResult.id]}
                    alt={`QR ${consumerResult.id}`}
                    style={{
                      width: 180,
                      maxWidth: '100%',
                      background: '#fff',
                      padding: 8,
                      borderRadius: 8,
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Daftar QR Code Produk">
          {products.length === 0 ? (
            <Empty />
          ) : (
            products.map((product) => (
              <div className="cc-list-item" key={product.id}>
                <div className="cc-list-row">
                  <div>
                    <strong>{product.name}</strong>
                    <p className="muted">{product.id}</p>
                  </div>

                  <button
                    type="button"
                    className="cc-secondary-button"
                    onClick={() => {
                      setConsumerCode(product.id);
                      setConsumerResult(product);
                    }}
                  >
                    Lihat Data
                  </button>
                </div>

                {qrCodes[product.id] ? (
                  <img
                    src={qrCodes[product.id]}
                    alt={`QR ${product.name}`}
                    style={{
                      width: 160,
                      maxWidth: '100%',
                      marginTop: 12,
                      padding: 7,
                      background: '#fff',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                    }}
                  />
                ) : (
                  <p className="muted">QR Code sedang dibuat...</p>
                )}
              </div>
            ))
          )}

          <div className="cc-notice">
            QR Code lokal menggunakan URL aplikasi dan ID batch.
            Agar dapat diverifikasi lintas perangkat, aplikasi memerlukan
            database online dan deployment.
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // DOKUMENTASI PENELITIAN
  // ==========================================

  function renderDocuments() {
    return (
      <>
        <Panel
          title="Dokumentasi Penelitian"
          description="Catat daftar bukti wawancara, foto, dan sampel penelitian."
        >
          <form className="cc-form" onSubmit={addDocument}>
            <Field label="Nama Dokumentasi">
              <input
                required
                value={documentTitle}
                onChange={(e) => setDocumentTitle(e.target.value)}
              />
            </Field>

            <Field label="Jenis Dokumentasi">
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
              >
                <option>Foto wawancara</option>
                <option>Foto toko</option>
                <option>Foto sampel beras</option>
                <option>Catatan penelitian</option>
                <option>Dokumen pendukung</option>
              </select>
            </Field>

            <button className="cc-primary-button" type="submit">
              + Tambah Dokumentasi
            </button>
          </form>
        </Panel>

        <Panel title="Bukti Wawancara">
          <div className="rice-grid">
            <PhotoCard
              title="Foto Bukti Wawancara"
              photo="/images/03_Foto_Wawancara/Foto_bukti_wawancara.jpg"
            />
          </div>
        </Panel>

        <Panel title="Daftar Dokumentasi">
          {documents.length === 0 ? (
            <Empty />
          ) : (
            documents.map((doc) => (
              <div className="cc-list-item" key={doc.id}>
                <strong>{doc.title}</strong>
                <p className="muted">{doc.type} · {doc.date}</p>
              </div>
            ))
          )}

          <div className="cc-notice">
            Modul ini mencatat daftar dokumentasi. File foto tetap dibaca
            dari folder public/images.
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // PRODUSEN / UMKM
  // ==========================================

  function renderBusinesses() {
    return (
      <>
        <Panel
          title="Data Produsen / UMKM"
          description="Catat pemasok, pabrik, produsen, atau pelaku usaha terkait."
        >
          <form className="cc-form" onSubmit={addBusiness}>
            <div className="cc-form-grid">
              <Field label="Nama Usaha">
                <select
                  required
                  value={businessForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setBusinessForm({
                      ...businessForm,
                      name,
                      address: name === 'Agen Beras Dua Saudara' ? AGEN_ADDRESS : '',
                    });
                  }}
                >
                  <option value="">Pilih nama usaha</option>
                  {MASTER_BUSINESSES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </Field>

              <Field label="Jenis Pelaku Usaha">
                <select
                  value={businessForm.type}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, type: e.target.value })
                  }
                >
                  <option>Produsen</option>
                  <option>Pabrik Penggilingan</option>
                  <option>Pemasok</option>
                  <option>Agen / Pedagang Beras</option>
                  <option>UMKM</option>
                </select>
              </Field>

              <Field label="Alamat">
                <input
                  value={businessForm.address}
                  readOnly={businessForm.name === 'Agen Beras Dua Saudara'}
                  placeholder="Alamat hanya tersedia untuk Agen Beras Dua Saudara"
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, address: e.target.value })
                  }
                />
              </Field>

              <Field label="Kontak">
                <input
                  value={businessForm.contact}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, contact: e.target.value })
                  }
                />
              </Field>
            </div>

            <button className="cc-primary-button" type="submit">
              + Tambah Data Usaha
            </button>
          </form>
        </Panel>

        <Panel title="Daftar Pelaku Usaha">
          {businesses.length === 0 ? (
            <Empty />
          ) : (
            businesses.map((business) => (
              <div className="cc-list-item" key={business.id || business.name}>
                <strong>{business.name}</strong>
                <span className="status">{business.type}</span>
                <p className="muted">{business.address}</p>

                {business.name === 'Agen Beras Dua Saudara' && (
                  <p>
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=AGEN+BERAS+DUA+SAUDARA+Jl.+Dempel+Kidul+Raya+No.35+Tlogosari+Kulon+Semarang"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Lihat lokasi di Google Maps
                    </a>
                  </p>
                )}

                <p className="muted">
                  Kontak: {business.contact || 'Belum diisi'}
                </p>
              </div>
            ))
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // KONSUMEN / VERIFIKATOR
  // ==========================================

  function renderConsumer() {
    return (
      <>
        <Panel
          title="Konsumen / Verifikator"
          description="Periksa informasi produk menggunakan kode batch."
        >
          <div className="cc-form">
            <Field label="Masukkan Kode Batch Produk">
              <input
                value={consumerCode}
                onChange={(e) => {
                  setConsumerCode(e.target.value);
                  setConsumerResult(null);
                }}
                placeholder="Masukkan ID batch produk"
              />
            </Field>

            <button
              type="button"
              className="cc-primary-button"
              onClick={verifyConsumer}
            >
              Verifikasi Produk
            </button>
          </div>

          {consumerResult === false && (
            <div className="cc-result cc-warning">
              Data produk tidak ditemukan. Periksa kembali kode batch.
            </div>
          )}

          {consumerResult && consumerResult !== false && (
            <div className="cc-result">
              <h3>{consumerResult.name}</h3>
              <p>ID Batch: {consumerResult.id}</p>
              <p>Asal: {consumerResult.origin || 'Belum tersedia'}</p>
              <p>Pemasok: {consumerResult.supplier || 'Belum tersedia'}</p>
              <p>Status registrasi: {consumerResult.status}</p>
              <p className="muted">
                Informasi berasal dari data yang dimasukkan ke prototype.
              </p>
            </div>
          )}
        </Panel>

        <Panel
          title="Pembayaran Solana"
          description="Pembayaran melalui Phantom Wallet di Solana Devnet."
        >
          <div className="cc-notice">
            <strong>Jaringan: Solana Devnet</strong>
            <p>
              Pembayaran prototype sebesar {PAYMENT_AMOUNT_SOL} SOL.
              Token Devnet tidak memiliki nilai uang sungguhan.
            </p>
          </div>

          <div className="cc-list-item">
            <strong>Status Wallet</strong>
            <p>{walletStatus}</p>

            {walletAddress && (
              <p className="cc-hash">{walletAddress}</p>
            )}

            {!walletAddress && (
              <button
                type="button"
                className="cc-primary-button"
                onClick={connectPhantom}
                disabled={walletConnecting}
              >
                {walletConnecting ? 'Menghubungkan...' : 'Hubungkan Phantom Wallet'}
              </button>
            )}
          </div>

          <div className="cc-list-item">
            <strong>Detail Pembayaran</strong>
            <p>Jumlah: {PAYMENT_AMOUNT_SOL} SOL</p>
            <p>Jaringan: Solana Devnet</p>
            <p>Alamat penerima:</p>
            <div className="cc-hash">{PAYMENT_RECEIVER}</div>

            <button
              type="button"
              className="cc-primary-button"
              onClick={payWithPhantom}
              disabled={!walletAddress || paymentSending}
            >
              {paymentSending
                ? 'Memproses Pembayaran...'
                : `Bayar ${PAYMENT_AMOUNT_SOL} SOL`}
            </button>

            {paymentStatus && (
              <div className="cc-result">{paymentStatus}</div>
            )}

            {paymentError && (
              <div className="cc-result cc-warning">{paymentError}</div>
            )}

            {paymentSignature && (
              <div style={{ marginTop: 12 }}>
                <strong>Transaction Signature</strong>
                <div className="cc-hash">{paymentSignature}</div>
                <a
                  href={`https://explorer.solana.com/tx/${paymentSignature}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Lihat transaksi di Solana Explorer
                </a>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Riwayat Pembayaran Solana">
          {payments.length === 0 ? (
            <Empty>Belum ada transaksi pembayaran.</Empty>
          ) : (
            payments.map((payment) => (
              <div className="cc-list-item" key={payment.id}>
                <strong>{payment.amount} SOL</strong>
                <span className="status">{payment.status}</span>
                <p className="muted">
                  {payment.date} · {payment.network}
                </p>
                <p>Wallet: {shortenWallet(payment.wallet)}</p>
                <div className="cc-hash">{payment.signature}</div>
                <a
                  href={`https://explorer.solana.com/tx/${payment.signature}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Lihat transaksi
                </a>
              </div>
            ))
          )}
        </Panel>

        <Panel title="Panduan Konsumen">
          <div className="cc-feature-grid">
            <div className="cc-feature">
              1. <strong>Periksa kode batch</strong>
              <p>Gunakan kode yang diberikan penjual.</p>
            </div>
            <div className="cc-feature">
              2. <strong>Lihat informasi produk</strong>
              <p>Periksa data yang tercatat.</p>
            </div>
            <div className="cc-feature">
              3. <strong>Perhatikan status</strong>
              <p>Bedakan data terdaftar dan hasil verifikasi.</p>
            </div>
            <div className="cc-feature">
              4. <strong>Laporkan ketidaksesuaian</strong>
              <p>Hubungi pihak penjual jika ada perbedaan.</p>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // NAVIGASI
  // ==========================================

  function renderContent() {
    switch (activeMenu) {
      case 'Dashboard':
        return renderDashboard();
      case 'Registrasi Produk':
        return renderRegistration();
      case 'AI Verification':
        return renderAI();
      case 'Pengetahuan Lokal':
        return renderKnowledge();
      case 'Verifikasi Komunitas':
        return renderCommunity();
      case 'Blockchain Registry':
        return renderBlockchain();
      case 'QR Verification':
        return renderQR();
      case 'Dokumentasi Penelitian':
        return renderDocuments();
      case 'Produsen / UMKM':
        return renderBusinesses();
      case 'Konsumen / Verifikator':
        return renderConsumer();
      default:
        return renderDashboard();
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">🌾 CertiChain Local</div>
        <div className="brand-subtitle">
          Sistem Verifikasi Produk Beras Lokal
        </div>

        <nav>
          <div className="menu-label">MENU UTAMA</div>

          {menus.map((item) => (
            <button
              key={item}
              type="button"
              className={`menu-item ${activeMenu === item ? 'active' : ''}`}
              onClick={() => setActiveMenu(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="mobile-menu-hint">
          <span>→ Geser ke kanan untuk melihat menu lainnya</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1 className="page-title">{activeMenu}</h1>
            <div className="muted">
              Platform verifikasi produk beras lokal
            </div>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}>
            {walletAddress ? (
              <>
                <span className="muted">
                  {shortenWallet(walletAddress)}
                </span>
                <button
                  type="button"
                  className="cc-secondary-button"
                  onClick={disconnectPhantom}
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                className="cc-primary-button"
                onClick={connectPhantom}
                disabled={walletConnecting}
              >
                {walletConnecting ? 'Menghubungkan...' : 'Connect Phantom'}
              </button>
            )}
            <div className="profile">Admin</div>
          </div>
        </header>

        {renderContent()}

        <footer className="muted cc-footer">
          CertiChain Local · Prototype UTS · Agen Beras Dua Saudara
        </footer>
      </main>
    </div>
  );
}


