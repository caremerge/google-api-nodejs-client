// Copyright 2026 Google LLC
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

import {
  Schema,
  SchemaItem,
  SchemaMethods,
  SchemaResources,
} from 'googleapis-common';

// Discovery fields that the templates emit as identifiers, types, or file
// names must be plain tokens; anything else could change the generated code.
const API_NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const API_VERSION = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const MEMBER_NAME = /^[A-Za-z_$][\w$-]*$/;
const METHOD_ID = /^[A-Za-z_$][\w$.-]*$/;
const HTTP_METHOD = /^[A-Z]+$/;
const TYPES = new Set([
  'any',
  'array',
  'boolean',
  'integer',
  'number',
  'object',
  'string',
]);

interface ResourceBag {
  methods?: SchemaMethods;
  resources?: SchemaResources;
}

function check(value: unknown, pattern: RegExp, label: string) {
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new Error(
      `Invalid ${label} in discovery document: ${JSON.stringify(value)}`
    );
  }
}

function checkItem(item: SchemaItem | undefined, where: string) {
  if (!item || typeof item !== 'object') {
    return;
  }
  if (item.type !== undefined && !TYPES.has(item.type)) {
    throw new Error(
      `Invalid type at ${where} in discovery document: ${JSON.stringify(
        item.type
      )}`
    );
  }
  if (item.$ref !== undefined) {
    check(item.$ref, IDENTIFIER, `$ref at ${where}`);
  }
  if (item.properties) {
    for (const [name, prop] of Object.entries(item.properties)) {
      checkItem(prop, `${where}.${name}`);
    }
  }
  checkItem(item.additionalProperties, `${where}.additionalProperties`);
  checkItem(item.items, `${where}.items`);
}

function checkResources(bag: ResourceBag, where: string) {
  for (const [name, method] of Object.entries(bag.methods || {})) {
    const path = `${where}${name}`;
    check(name, MEMBER_NAME, `method name ${path}`);
    check(method.httpMethod, HTTP_METHOD, `httpMethod of ${path}`);
    if (method.id !== undefined) {
      check(method.id, METHOD_ID, `id of ${path}`);
    }
    if (method.request?.$ref !== undefined) {
      check(method.request.$ref, IDENTIFIER, `request of ${path}`);
    }
    if (method.response?.$ref !== undefined) {
      check(method.response.$ref, IDENTIFIER, `response of ${path}`);
    }
    for (const [pname, param] of Object.entries(method.parameters || {})) {
      checkItem(param, `${path}.${pname}`);
    }
  }
  for (const [name, resource] of Object.entries(bag.resources || {})) {
    check(name, MEMBER_NAME, `resource name ${where}${name}`);
    checkResources(resource, `${where}${name}.`);
  }
}

/**
 * Throw if a discovery document contains a value that the generator would
 * have to emit as code rather than as a string or comment.
 * @param schema Discovery document for a single API
 */
export function validateSchema(schema: Schema) {
  check(schema.name, API_NAME, 'API name');
  check(schema.version, API_VERSION, 'API version');
  for (const [key, item] of Object.entries(schema.schemas || {})) {
    check(key, IDENTIFIER, 'schema name');
    check(item.id, IDENTIFIER, `id of schema ${key}`);
    checkItem(item, `schemas.${key}`);
  }
  for (const [name, param] of Object.entries(schema.parameters || {})) {
    checkItem(param, `parameters.${name}`);
  }
  checkResources(schema, '');
}
