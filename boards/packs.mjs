// What of each family's tools goes into the app, for build.mjs: by the folder of dist/web/tools they get (a family's `tools`, families.js), their npm
// package; of its archives the files every chip needs (`all`) and those of one chip (`of`, by a family's `database`); the programs in it nothing
// here runs (`no`); of Silinx's own data the files of a chip (`data`).
const YO = '@yowasp/nextpnr-', trellis = /^(ecpbram|ecpmulti|ecppll|ecpunpack)\./;
export const PACKS = {
  gowin: { npm: `${YO}himbaechel-gowin`, all: /^python\//, of: k => [`/chipdb-${k}.bin`] },
  ice40: { npm: `${YO}ice40`, all: /^$/, of: k => [`/chipdb-${k}.bin`], no: /^(icebram|icemulti|icepll)\./ },
  ecp5: { npm: `${YO}ecp5`, all: /\/(tiledata\/.*|devices\.json)$/, of: k => [`/chipdb-${k}.bin`, `/LFE5U-${k.toUpperCase()}F/`.replace('KF', 'F')], no: trellis },
  machxo2: { npm: `${YO}machxo2`, all: /\/(MachXO[23]\/tiledata\/.*|devices\.json)$/, of: k => [`/chipdb-${k}.bin`, k === '1200' ? '/LCMXO2-1200/' : `/LCMXO3-${k}/`], no: trellis },
  nexus: { npm: `${YO}nexus`, all: /^$/, of: k => [`/chipdb-${k}.bin`] },
  // (Silinx's own two: a chip's database a file of its own, fetched by it)
  spartan3e: { npm: '@silinx/nextpnr-himbaechel-spartan3e', data: (k, { device, pkg, speed }) => [`devices/${device}${pkg}${speed}.json.gz`, 'bitdb/s3e-tiles.json', ...['bram', 'layout', 'lut', 'slice', 'tiles', `${pkg}-pads`].map(x => `bitdb/${device}-${x}.json`)] },
  xc7: { npm: '@silinx/nextpnr-himbaechel-xc7', data: (k, { device, pkg, speed }) => [`bitdb/xc7/${device}${pkg}${speed}.json.gz`] },
};
