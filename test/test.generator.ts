// Copyright 2020 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//    http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import * as assert from 'assert';
import * as fs from 'fs';
import {createRequire} from 'module';
import * as os from 'os';
import * as path from 'path';
import * as sinon from 'sinon';
import * as proxyquire from 'proxyquire';
import {describe, it, afterEach} from 'mocha';
import * as nock from 'nock';
import * as ts from 'typescript';
import * as gen from '../src/generator/generator';

const MARKER = '__generatorMarker';
const runs = `globalThis.${MARKER} = true`;

// Each string field below would run `runs` if it were emitted as code.
function discoveryDoc(name: string) {
  return {
    name,
    version: 'v1',
    title: `Widgets */ ${runs}; /*`,
    description: `*/ ${runs}; /*`,
    rootUrl: `https://widgets.googleapis.com/' + (${runs}, '') + '`,
    servicePath: '',
    parameters: {
      [`key'\n${runs}`]: {type: 'string', location: 'query'},
    },
    schemas: {
      Widget: {
        id: 'Widget',
        type: 'object',
        properties: {
          [`it's\n}\n${runs};\ninterface Tail { y`]: {type: 'string'},
        },
      },
    },
    resources: {
      widgets: {
        methods: {
          list: {
            id: `${name}.widgets.list`,
            httpMethod: 'GET',
            path: `v1/' + (${runs}, '') + '\\`,
            parameterOrder: [`id' + (${runs}, '') + '`],
            fragment: `*/ } ${runs}; class Tail { /*`,
            parameters: {
              [`id' + (${runs}, '') + '`]: {
                type: 'string',
                location: 'path',
                required: true,
              },
            },
            mediaUpload: {
              protocols: {simple: {path: `upload\r' + (${runs}, '') + '`}},
            },
            response: {$ref: 'Widget'},
          },
        },
      },
    },
  };
}

function writeDoc(doc: {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discovery-'));
  const docPath = path.join(dir, 'doc.json');
  fs.writeFileSync(docPath, JSON.stringify(doc));
  return docPath;
}

function remove(target: string) {
  if (!fs.existsSync(target)) {
    return;
  }
  if (fs.statSync(target).isDirectory()) {
    fs.readdirSync(target).forEach(entry => remove(path.join(target, entry)));
    fs.rmdirSync(target);
  } else {
    fs.unlinkSync(target);
  }
}

function generatedDir(name: string) {
  return path.join(__dirname, '../../src/apis', name);
}

function loadGenerated(tsPath: string) {
  const {outputText} = ts.transpileModule(fs.readFileSync(tsPath, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS},
  });
  const jsPath = tsPath.replace(/\.ts$/, '.js');
  fs.writeFileSync(jsPath, outputText);
  return createRequire(__filename)(jsPath);
}

describe(__filename, () => {
  nock.disableNetConnect();
  const sandbox = sinon.createSandbox();

  afterEach(() => sandbox.restore());

  it('should read from cache if flag is passed', async () => {
    // This test relies on the disabled network being enabled
    const generator = new gen.Generator();
    const genStub = sandbox.stub(generator, 'generateAPI').resolves();
    const idxStub = sandbox.stub(generator, 'generateIndex').resolves();
    await generator.generateAllAPIs('', true);
    assert.ok(genStub.called);
    assert.ok(idxStub.calledOnce);
  });

  it('should read from disco if flag is passed', async () => {
    let downloadCalled = false;
    const {Generator} = proxyquire('../src/generator/generator', {
      './download': {
        downloadDiscoveryDocs: async () => {
          downloadCalled = true;
        },
      },
    });
    const generator = new Generator();
    const genStub = sandbox.stub(generator, 'generateAPI').resolves();
    const idxStub = sandbox.stub(generator, 'generateIndex').resolves();
    const discoUrl = 'https://www.googleapis.com/discovery/v1/apis/';
    await generator.generateAllAPIs(discoUrl, false);
    assert.ok(genStub.called);
    assert.ok(idxStub.calledOnce);
    assert.ok(downloadCalled);
  });

  it('loads existing version from package.json', async () => {
    const generator = new gen.Generator();
    const [pkgPath, pkgData] = await generator.getPkgPathAndData(
      'src/apis/',
      'bigquery',
      'look I am bigquery',
      '1.2.3'
    );
    assert.ok(pkgPath.endsWith('package.json'));
    assert.strictEqual(pkgData.name, 'bigquery');
    assert.strictEqual(pkgData.desc, 'look I am bigquery');
  });

  it('uses default version if no package.json found', async () => {
    const generator = new gen.Generator();
    const [pkgPath, pkgData] = await generator.getPkgPathAndData(
      'src/apis/',
      'fake-api',
      'look I am fake'
    );
    assert.ok(pkgPath.endsWith('package.json'));
    assert.strictEqual(pkgData.version, '0.1.0');
    assert.strictEqual(pkgData.name, 'fake-api');
    assert.strictEqual(pkgData.desc, 'look I am fake');
  });

  it('should emit discovery strings as data, not code', async () => {
    const name = 'generatorstrings';
    const docPath = writeDoc(discoveryDoc(name));
    const globals = global as {[key: string]: unknown};
    globals[MARKER] = false;
    try {
      const tsPath = await new gen.Generator().generateAPI(docPath);
      const client = new (loadGenerated(tsPath)[`${name}_v1`].Generatorstrings)(
        {}
      );
      const err = await new Promise<Error>(resolve =>
        client.widgets.list({}, resolve)
      );
      assert.strictEqual(
        err.message,
        `Missing required parameters: id' + (${runs}, '') + '`
      );
      assert.strictEqual(globals[MARKER], false);
    } finally {
      delete globals[MARKER];
      remove(generatedDir(name));
      remove(path.dirname(docPath));
    }
  });

  type Doc = ReturnType<typeof discoveryDoc>;
  const unsafeIdentifiers: Array<[string, (doc: Doc) => void]> = [
    ['API name', doc => (doc.name = `x\n${runs}`)],
    ['API version', doc => (doc.version = '../v1')],
    ['schema id', doc => (doc.schemas.Widget.id = `Widget {}\n${runs}`)],
    [
      'property type',
      doc =>
        (Object.values(doc.schemas.Widget.properties)[0].type = `any\n${runs}`),
    ],
    [
      'response $ref',
      doc => (doc.resources.widgets.methods.list.response.$ref = `W;${runs}`),
    ],
    [
      'httpMethod',
      doc => (doc.resources.widgets.methods.list.httpMethod = `GET' + ${runs}`),
    ],
    [
      'resource name',
      doc => {
        const resources = doc.resources as {[key: string]: {}};
        resources[`w() {}\n${runs}`] = resources.widgets;
      },
    ],
  ];
  for (const [field, mutate] of unsafeIdentifiers) {
    it(`should reject a discovery doc with an unsafe ${field}`, async () => {
      const name = 'generatoridentifiers';
      const doc = discoveryDoc(name);
      mutate(doc);
      const docPath = writeDoc(doc);
      try {
        await assert.rejects(
          new gen.Generator().generateAPI(docPath),
          /in discovery document/
        );
        assert.ok(!fs.existsSync(generatedDir(name)));
      } finally {
        remove(generatedDir(name));
        remove(path.dirname(docPath));
      }
    });
  }

  it('should only fetch discovery docs from googleapis.com', async () => {
    const scope = nock('https://widgets.example.com').get('/doc').reply(200);
    await assert.rejects(
      new gen.Generator().generateAPI('https://widgets.example.com/doc'),
      /googleapis\.com/
    );
    assert.ok(!scope.isDone());
    nock.cleanAll();
  });
});
