// No build do Windows feito fora do Windows: grava ícone e dados da versão no .exe sem depender do wine.
const path = require('path'), fs = require('fs');
exports.default = async (ctx) => {
  if (ctx.electronPlatformName !== 'win32' || process.platform === 'win32') return;
  const ResEdit = await import('resedit');
  const R = ResEdit.default || ResEdit;
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const data = fs.readFileSync(exe);
  const pe = R.NtExecutable.from(data, { ignoreCert: true });
  const res = R.NtExecutableResource.from(pe);
  const icoPath = path.join(ctx.outDir, '.icon-ico', 'icon.ico');
  if (fs.existsSync(icoPath)) {
    const ico = R.Data.IconFile.from(fs.readFileSync(icoPath));
    R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, ico.icons.map((i) => i.data));
  }
  const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0];
  if (vi) {
    const v = ctx.packager.appInfo.version.split('.').map(Number);
    vi.setFileVersion(v[0], v[1], v[2], 0, 1033); vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
    vi.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Central App Devocional', FileDescription: 'Central App Devocional', CompanyName: 'App Devocional', InternalName: 'Central App Devocional', OriginalFilename: path.basename(exe) });
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(pe);
  fs.writeFileSync(exe, Buffer.from(pe.generate()));
};
