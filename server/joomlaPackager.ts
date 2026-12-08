import zlib from 'zlib';

export interface ZipFileEntry {
  name: string;
  content: string | Buffer;
}

// Precompute IEEE 802.3 CRC32 lookup table once
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipArchive(entries: ZipFileEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const cleanName = entry.name.replace(/^\/+/, '');
    const nameBuf = Buffer.from(cleanName, 'utf-8');
    const rawBuf = Buffer.isBuffer(entry.content)
      ? entry.content
      : Buffer.from(entry.content, 'utf-8');
    const compressed = zlib.deflateRawSync(rawBuf);
    const checksum = crc32(rawBuf);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed: 2.0
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra field length

    localParts.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralBuffer = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuffer, eocd]);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMysqlSchemaSql(tablePrefix = '#__'): string {
  return `-- Skema Database MySQL untuk Ekstensi Joomla Kineta Coach (Joomla 4.x / 5.x)
-- Catatan: Prefix "#__" otomatis diganti Joomla saat instalasi komponen.
-- Jika mengimpor manual via phpMyAdmin, ganti "#__" dengan prefix tabel Joomla Anda (misal "jos_").

CREATE TABLE IF NOT EXISTS \`${tablePrefix}kinetacoach_members\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`joomla_user_id\` INT UNSIGNED NULL DEFAULT NULL,
  \`name\` VARCHAR(120) NOT NULL,
  \`email\` VARCHAR(190) NOT NULL,
  \`phone\` VARCHAR(32) NOT NULL DEFAULT '',
  \`age\` TINYINT UNSIGNED NOT NULL DEFAULT 28,
  \`height_cm\` SMALLINT UNSIGNED NOT NULL DEFAULT 170,
  \`weight_kg\` DECIMAL(5,2) NOT NULL DEFAULT 70.00,
  \`target_weight_kg\` DECIMAL(5,2) NOT NULL DEFAULT 70.00,
  \`goal\` VARCHAR(64) NOT NULL DEFAULT 'Tambah Massa Otot',
  \`experience_level\` VARCHAR(32) NOT NULL DEFAULT 'Menengah',
  \`plan_id\` VARCHAR(32) NOT NULL DEFAULT 'elite',
  \`daily_calories\` SMALLINT UNSIGNED NOT NULL DEFAULT 2200,
  \`protein_target_g\` SMALLINT UNSIGNED NOT NULL DEFAULT 140,
  \`admin_coach_note\` TEXT NULL,
  \`status\` ENUM('active','suspended') NOT NULL DEFAULT 'active',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`expires_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uniq_email\` (\`email\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`${tablePrefix}kinetacoach_body_interventions\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`member_id\` VARCHAR(64) NOT NULL,
  \`body_part\` VARCHAR(80) NOT NULL,
  \`custom_body_part\` VARCHAR(120) NULL DEFAULT NULL,
  \`angle\` VARCHAR(40) NOT NULL DEFAULT 'Tampak Depan',
  \`pain_level\` TINYINT UNSIGNED NOT NULL DEFAULT 3,
  \`focus_goal\` VARCHAR(160) NOT NULL,
  \`summary\` TEXT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_member_bi\` (\`member_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`${tablePrefix}kinetacoach_activities\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`member_id\` VARCHAR(64) NOT NULL,
  \`activity_type\` VARCHAR(48) NOT NULL DEFAULT 'Latihan Beban',
  \`title\` VARCHAR(160) NOT NULL,
  \`duration_minutes\` SMALLINT UNSIGNED NOT NULL DEFAULT 45,
  \`calories_burned\` SMALLINT UNSIGNED NOT NULL DEFAULT 300,
  \`total_volume_kg\` INT UNSIGNED NULL DEFAULT NULL,
  \`total_sets\` SMALLINT UNSIGNED NULL DEFAULT NULL,
  \`rpe\` TINYINT UNSIGNED NOT NULL DEFAULT 8,
  \`recorded_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_member_act\` (\`member_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`${tablePrefix}kinetacoach_videos\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`title\` VARCHAR(160) NOT NULL,
  \`category\` VARCHAR(64) NOT NULL,
  \`target_body_part\` VARCHAR(80) NOT NULL DEFAULT 'Seluruh Tubuh',
  \`level\` VARCHAR(32) NOT NULL DEFAULT 'Menengah',
  \`duration_minutes\` SMALLINT UNSIGNED NOT NULL DEFAULT 12,
  \`estimated_calories\` SMALLINT UNSIGNED NOT NULL DEFAULT 90,
  \`video_url\` VARCHAR(512) NOT NULL,
  \`coach_cue\` TEXT NOT NULL,
  \`featured\` TINYINT(1) NOT NULL DEFAULT 1,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;
}

export function buildUninstallMysqlSql(): string {
  return `DROP TABLE IF EXISTS \`#__kinetacoach_activities\`;
DROP TABLE IF EXISTS \`#__kinetacoach_body_interventions\`;
DROP TABLE IF EXISTS \`#__kinetacoach_videos\`;
DROP TABLE IF EXISTS \`#__kinetacoach_members\`;
`;
}

export function buildModKinetaCoachZip(baseAppUrl: string): Buffer {
  const safeBaseUrl = escapeXml(baseAppUrl.replace(/\/+$/, ''));

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<extension type="module" client="site" method="upgrade">
  <name>Kineta Coach — Virtual Gym &amp; Strength Trainer</name>
  <author>Kineta Coach Studio</author>
  <creationDate>2026-12-07</creationDate>
  <version>2.1.0</version>
  <description>Modul Joomla 4/5 untuk menampilkan portal Kineta Coach (Latihan Beban, Pelacak Kalori, Analisis Foto Bagian Tubuh, &amp; Pendaftaran Gratis).</description>
  <namespace path="src">Kineta\\Module\\Kinetacoach</namespace>
  <files>
    <folder module="mod_kinetacoach">services</folder>
    <folder>src</folder>
    <folder>tmpl</folder>
  </files>
  <config>
    <fields name="params">
      <fieldset name="basic" label="Pengaturan Kineta Coach">
        <field
          name="app_url"
          type="url"
          label="URL Server Kineta Coach"
          description="Alamat aplikasi Kineta Coach yang aktif melayani API &amp; AI Coach."
          default="${safeBaseUrl}"
        />
        <field
          name="default_view"
          type="list"
          label="Halaman Awal Modul"
          default="portal"
        >
          <option value="portal">Beranda &amp; Program Latihan</option>
          <option value="register">Form Pendaftaran Gratis</option>
          <option value="login">Login Member</option>
          <option value="admin">Panel Admin Coach</option>
        </field>
        <field
          name="render_mode"
          type="list"
          label="Mode Tampilan di Joomla"
          default="app_embed"
        >
          <option value="app_embed">Aplikasi Interaktif Penuh (Rekomendasi + Kamera)</option>
          <option value="native_api">Widget HTML Native PHP via REST API</option>
        </field>
        <field
          name="height_px"
          type="number"
          label="Tinggi Frame (px)"
          default="840"
          min="480"
          max="1800"
        />
      </fieldset>
    </fields>
  </config>
</extension>
`;

  const providerPhp = `<?php
defined('_JEXEC') or die;

use Joomla\\CMS\\Extension\\Service\\Provider\\Module as ModuleServiceProvider;
use Joomla\\CMS\\Extension\\Service\\Provider\\ModuleDispatcherFactory;
use Joomla\\DI\\Container;
use Joomla\\DI\\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->registerServiceProvider(new ModuleDispatcherFactory('\\\\Kineta\\\\Module\\\\Kinetacoach'));
        $container->registerServiceProvider(new ModuleServiceProvider());
    }
};
`;

  const dispatcherPhp = `<?php
namespace Kineta\\Module\\Kinetacoach\\Site\\Dispatcher;

defined('_JEXEC') or die;

use Joomla\\CMS\\Dispatcher\\AbstractModuleDispatcher;

class Dispatcher extends AbstractModuleDispatcher
{
    protected function getLayoutData(): array
    {
        $data = parent::getLayoutData();
        $params = $data['params'];

        $appUrl = rtrim((string) $params->get('app_url', '${baseAppUrl.replace(/'/g, "\\'")}'), '/');
        $defaultView = (string) $params->get('default_view', 'portal');
        $renderMode = (string) $params->get('render_mode', 'app_embed');
        $heightPx = max(480, min(1800, (int) $params->get('height_px', 840)));

        $data['kinetaAppUrl'] = $appUrl;
        $data['kinetaIframeSrc'] = $appUrl . '/?view=' . rawurlencode($defaultView) . '&embed=joomla';
        $data['kinetaRenderMode'] = $renderMode;
        $data['kinetaHeightPx'] = $heightPx;

        if ($renderMode === 'native_api' && $appUrl !== '') {
            $ctx = stream_context_create(['http' => ['timeout' => 5]]);
            $json = @file_get_contents($appUrl . '/api/public/portal', false, $ctx);
            $data['kinetaPortalData'] = $json ? json_decode($json, true) : null;
        } else {
            $data['kinetaPortalData'] = null;
        }

        return $data;
    }
}
`;

  const tmplPhp = `<?php
defined('_JEXEC') or die;

$safeSrc = htmlspecialchars($kinetaIframeSrc ?? '', ENT_QUOTES, 'UTF-8');
$safeApp = htmlspecialchars($kinetaAppUrl ?? '', ENT_QUOTES, 'UTF-8');
$height = (int) ($kinetaHeightPx ?? 840);
?>
<div class="kineta-joomla-module" style="width:100%;max-width:100%;margin:0 auto;">
  <?php if (($kinetaRenderMode ?? 'app_embed') === 'native_api' && !empty($kinetaPortalData)) : ?>
    <?php
      $coach = $kinetaPortalData['coach'] ?? [];
      $programs = array_slice($kinetaPortalData['programs'] ?? [], 0, 4);
      $videos = array_slice($kinetaPortalData['videoRecommendations'] ?? [], 0, 3);
    ?>
    <div style="background:#0f172a;color:#fff;padding:24px;border-radius:16px;margin-bottom:16px;">
      <p style="font-size:12px;color:#fb923c;margin:0 0 6px;font-weight:600;">
        <?php echo htmlspecialchars($coach['title'] ?? 'Strength Coach', ENT_QUOTES, 'UTF-8'); ?>
      </p>
      <h3 style="margin:0 0 8px;font-size:22px;">
        <?php echo htmlspecialchars($coach['name'] ?? 'Coach Raka Pratama', ENT_QUOTES, 'UTF-8'); ?>
      </h3>
      <p style="margin:0 0 16px;font-size:14px;color:#cbd5e1;line-height:1.5;">
        <?php echo htmlspecialchars($coach['bio'] ?? '', ENT_QUOTES, 'UTF-8'); ?>
      </p>
      <a href="<?php echo $safeApp; ?>/?view=register" target="_blank" rel="noopener"
         style="display:inline-block;padding:10px 18px;background:#ea580c;color:#fff;border-radius:10px;font-weight:600;text-decoration:none;">
        Daftar Gratis (Rp 0) &amp; Mulai Latihan
      </a>
    </div>
    <?php if (!empty($programs)) : ?>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:16px;">
        <?php foreach ($programs as $prog) : ?>
          <div style="border:1px solid #e2e8f0;background:#fff;padding:16px;border-radius:12px;">
            <div style="font-size:11px;color:#64748b;"><?php echo htmlspecialchars(($prog['category'] ?? '') . ' · ' . ($prog['durationWeeks'] ?? '') . ' Minggu', ENT_QUOTES, 'UTF-8'); ?></div>
            <h4 style="margin:6px 0;font-size:15px;color:#0f172a;"><?php echo htmlspecialchars($prog['title'] ?? '', ENT_QUOTES, 'UTF-8'); ?></h4>
            <p style="margin:0;font-size:13px;color:#475569;"><?php echo htmlspecialchars($prog['subtitle'] ?? '', ENT_QUOTES, 'UTF-8'); ?></p>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if (!empty($videos)) : ?>
      <div style="border:1px solid #e2e8f0;background:#fff;padding:16px;border-radius:12px;">
        <h4 style="margin:0 0 10px;font-size:15px;color:#0f172a;">Rekomendasi Video Coach</h4>
        <?php foreach ($videos as $vid) : ?>
          <div style="padding:8px 0;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-size:13px;color:#0f172a;font-weight:600;"><?php echo htmlspecialchars($vid['title'] ?? '', ENT_QUOTES, 'UTF-8'); ?></span>
            <a href="<?php echo htmlspecialchars($vid['videoUrl'] ?? '#', ENT_QUOTES, 'UTF-8'); ?>" target="_blank" rel="noopener" style="font-size:12px;color:#ea580c;font-weight:600;">Tonton</a>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  <?php else : ?>
    <div style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#f8fafc;">
      <iframe
        src="<?php echo $safeSrc; ?>"
        title="Kineta Coach Virtual Gym Studio"
        style="width:100%;height:<?php echo $height; ?>px;border:0;display:block;"
        allow="camera; microphone; clipboard-write; fullscreen"
        loading="lazy"
      ></iframe>
      <div style="padding:8px 14px;background:#0f172a;color:#cbd5e1;font-size:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <span>Kineta Coach · Joomla 4/5 Module</span>
        <a href="<?php echo $safeSrc; ?>" target="_blank" rel="noopener" style="color:#fb923c;font-weight:600;text-decoration:none;">
          Buka di Tab Penuh &rarr;
        </a>
      </div>
    </div>
  <?php endif; ?>
</div>
`;

  return createZipArchive([
    { name: 'mod_kinetacoach.xml', content: xml },
    { name: 'services/provider.php', content: providerPhp },
    { name: 'src/Dispatcher/Dispatcher.php', content: dispatcherPhp },
    { name: 'tmpl/default.php', content: tmplPhp },
  ]);
}

export function buildComKinetaCoachZip(baseAppUrl: string): Buffer {
  const safeBaseUrl = escapeXml(baseAppUrl.replace(/\/+$/, ''));

  const componentXml = `<?xml version="1.0" encoding="utf-8"?>
<extension type="component" method="upgrade">
  <name>com_kinetacoach</name>
  <author>Kineta Coach Studio</author>
  <creationDate>2026-12-07</creationDate>
  <version>2.1.0</version>
  <description>Komponen Joomla 4/5 untuk Kineta Coach (Personal Trainer Beban, Pendaftaran Gratis, Evaluasi Foto Bagian Tubuh AI, &amp; Skema MySQL).</description>
  <namespace path="src">Kineta\\Component\\Kinetacoach</namespace>

  <install>
    <sql>
      <file driver="mysql" charset="utf8">sql/install.mysql.utf8.sql</file>
    </sql>
  </install>
  <uninstall>
    <sql>
      <file driver="mysql" charset="utf8">sql/uninstall.mysql.utf8.sql</file>
    </sql>
  </uninstall>

  <files folder="site">
    <folder>src</folder>
    <folder>tmpl</folder>
  </files>

  <administration>
    <menu>Kineta Coach</menu>
    <files folder="admin">
      <filename>access.xml</filename>
      <filename>config.xml</filename>
      <folder>services</folder>
      <folder>sql</folder>
      <folder>src</folder>
      <folder>tmpl</folder>
    </files>
  </administration>
</extension>
`;

  const accessXml = `<?xml version="1.0" encoding="utf-8"?>
<access component="com_kinetacoach">
  <section name="component">
    <action name="core.admin" title="JACTION_ADMIN" />
    <action name="core.manage" title="JACTION_MANAGE" />
  </section>
</access>
`;

  const configXml = `<?xml version="1.0" encoding="utf-8"?>
<config>
  <fieldset name="general" label="Konfigurasi Server &amp; Tampilan Kineta Coach">
    <field
      name="app_url"
      type="url"
      label="URL Backend Kineta Coach"
      description="Alamat aktif server Kineta Coach (AI Vision, Program Latihan Beban &amp; Auth)."
      default="${safeBaseUrl}"
    />
    <field
      name="default_view"
      type="list"
      label="Tampilan Default Halaman"
      default="portal"
    >
      <option value="portal">Beranda Utama</option>
      <option value="register">Pendaftaran Member Gratis</option>
      <option value="login">Login Member</option>
    </field>
    <field
      name="height_px"
      type="number"
      label="Tinggi Viewport Aplikasi (px)"
      default="900"
      min="540"
      max="2000"
    />
  </fieldset>
</config>
`;

  const adminProviderPhp = `<?php
defined('_JEXEC') or die;

use Joomla\\CMS\\Dispatcher\\ComponentDispatcherFactoryInterface;
use Joomla\\CMS\\Extension\\ComponentInterface;
use Joomla\\CMS\\Extension\\Service\\Provider\\ComponentDispatcherFactory;
use Joomla\\CMS\\Extension\\Service\\Provider\\MVCFactory;
use Joomla\\CMS\\MVC\\Factory\\MVCFactoryInterface;
use Joomla\\DI\\Container;
use Joomla\\DI\\ServiceProviderInterface;
use Kineta\\Component\\Kinetacoach\\Administrator\\Extension\\KinetacoachComponent;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->registerServiceProvider(new MVCFactory('\\\\Kineta\\\\Component\\\\Kinetacoach'));
        $container->registerServiceProvider(new ComponentDispatcherFactory('\\\\Kineta\\\\Component\\\\Kinetacoach'));

        $container->set(
            ComponentInterface::class,
            function (Container $container) {
                $component = new KinetacoachComponent($container->get(ComponentDispatcherFactoryInterface::class));
                $component->setMVCFactory($container->get(MVCFactoryInterface::class));
                return $component;
            }
        );
    }
};
`;

  const adminExtensionPhp = `<?php
namespace Kineta\\Component\\Kinetacoach\\Administrator\\Extension;

defined('_JEXEC') or die;

use Joomla\\CMS\\Extension\\MVCComponent;

class KinetacoachComponent extends MVCComponent
{
}
`;

  const adminControllerPhp = `<?php
namespace Kineta\\Component\\Kinetacoach\\Administrator\\Controller;

defined('_JEXEC') or die;

use Joomla\\CMS\\MVC\\Controller\\BaseController;

class DisplayController extends BaseController
{
    protected $default_view = 'dashboard';
}
`;

  const adminTmplPhp = `<?php
defined('_JEXEC') or die;

use Joomla\\CMS\\Component\\ComponentHelper;

$params = ComponentHelper::getParams('com_kinetacoach');
$appUrl = rtrim((string) $params->get('app_url', '${baseAppUrl.replace(/'/g, "\\'")}'), '/');
$safeAppUrl = htmlspecialchars($appUrl, ENT_QUOTES, 'UTF-8');
?>
<div class="card p-4">
  <h2>Kineta Coach — Integrasi Joomla 4 / 5</h2>
  <p>Komponen dan tabel database MySQL (<code>#__kinetacoach_*</code>) telah terpasang.</p>
  <p><strong>URL Backend Terhubung:</strong> <code><?php echo $safeAppUrl; ?></code></p>
  <div class="d-flex gap-2 mt-3">
    <a class="btn btn-primary" href="<?php echo $safeAppUrl; ?>/?view=admin" target="_blank" rel="noopener">
      Buka Panel Admin &amp; Pendampingan 1-on-1
    </a>
    <a class="btn btn-secondary" href="<?php echo $safeAppUrl; ?>/?view=portal" target="_blank" rel="noopener">
      Lihat Halaman Member
    </a>
  </div>
</div>
`;

  const siteControllerPhp = `<?php
namespace Kineta\\Component\\Kinetacoach\\Site\\Controller;

defined('_JEXEC') or die;

use Joomla\\CMS\\MVC\\Controller\\BaseController;

class DisplayController extends BaseController
{
    protected $default_view = 'app';
}
`;

  const siteTmplPhp = `<?php
defined('_JEXEC') or die;

use Joomla\\CMS\\Component\\ComponentHelper;
use Joomla\\CMS\\Factory;

$params = ComponentHelper::getParams('com_kinetacoach');
$input = Factory::getApplication()->getInput();
$menuView = $input->getCmd('kineta_view', (string) $params->get('default_view', 'portal'));
$appUrl = rtrim((string) $params->get('app_url', '${baseAppUrl.replace(/'/g, "\\'")}'), '/');
$height = max(540, min(2000, (int) $params->get('height_px', 900)));
$iframeSrc = htmlspecialchars($appUrl . '/?view=' . rawurlencode($menuView) . '&embed=joomla', ENT_QUOTES, 'UTF-8');
?>
<div class="com-kinetacoach-wrapper" style="width:100%;max-width:100%;">
  <iframe
    src="<?php echo $iframeSrc; ?>"
    title="Kineta Coach Studio"
    style="width:100%;height:<?php echo $height; ?>px;border:0;border-radius:16px;display:block;background:#f8fafc;"
    allow="camera; microphone; clipboard-write; fullscreen"
  ></iframe>
</div>
`;

  const siteMenuXml = `<?xml version="1.0" encoding="utf-8"?>
<metadata>
  <layout title="Kineta Coach — Aplikasi Member &amp; Pelatih">
    <message>Menampilkan portal Kineta Coach (Gratis) di halaman utama Joomla Anda.</message>
  </layout>
  <fields name="request">
    <fieldset name="request">
      <field
        name="kineta_view"
        type="list"
        label="Halaman Awal"
        default="portal"
      >
        <option value="portal">Beranda Utama</option>
        <option value="register">Pendaftaran Gratis</option>
        <option value="login">Login Member</option>
      </field>
    </fieldset>
  </fields>
</metadata>
`;

  return createZipArchive([
    { name: 'com_kinetacoach.xml', content: componentXml },
    { name: 'admin/access.xml', content: accessXml },
    { name: 'admin/config.xml', content: configXml },
    { name: 'admin/services/provider.php', content: adminProviderPhp },
    { name: 'admin/src/Extension/KinetacoachComponent.php', content: adminExtensionPhp },
    { name: 'admin/src/Controller/DisplayController.php', content: adminControllerPhp },
    { name: 'admin/tmpl/dashboard/default.php', content: adminTmplPhp },
    { name: 'admin/sql/install.mysql.utf8.sql', content: buildMysqlSchemaSql('#__') },
    { name: 'admin/sql/uninstall.mysql.utf8.sql', content: buildUninstallMysqlSql() },
    { name: 'site/src/Controller/DisplayController.php', content: siteControllerPhp },
    { name: 'site/tmpl/app/default.php', content: siteTmplPhp },
    { name: 'site/tmpl/app/default.xml', content: siteMenuXml },
  ]);
}

export function buildJoomlaPackageZip(baseAppUrl: string): Buffer {
  const pkgXml = `<?xml version="1.0" encoding="utf-8"?>
<extension type="package" method="upgrade">
  <name>Kineta Coach Complete Package (Joomla 4/5)</name>
  <author>Kineta Coach Studio</author>
  <creationDate>2026-12-07</creationDate>
  <packagename>kinetacoach</packagename>
  <version>2.1.0</version>
  <description>Paket lengkap berisi Komponen (Menu Item + Skema MySQL) dan Modul Kineta Coach untuk Joomla 4.x / 5.x.</description>
  <files folder="packages">
    <file type="component" id="com_kinetacoach">com_kinetacoach.zip</file>
    <file type="module" id="mod_kinetacoach" client="site">mod_kinetacoach.zip</file>
  </files>
</extension>
`;

  const comZip = buildComKinetaCoachZip(baseAppUrl);
  const modZip = buildModKinetaCoachZip(baseAppUrl);

  return createZipArchive([
    { name: 'pkg_kinetacoach.xml', content: pkgXml },
    { name: 'packages/com_kinetacoach.zip', content: comZip },
    { name: 'packages/mod_kinetacoach.zip', content: modZip },
  ]);
}
