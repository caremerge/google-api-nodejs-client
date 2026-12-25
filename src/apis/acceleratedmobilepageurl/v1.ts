// Copyright 2020 Google LLC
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

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-interface */
/* eslint-disable @typescript-eslint/no-namespace */
/* eslint-disable no-irregular-whitespace */

import {
  OAuth2Client,
  JWT,
  Compute,
  UserRefreshClient,
  BaseExternalAccountClient,
  GaxiosPromise,
  GoogleConfigurable,
  createAPIRequest as createUncheckedAPIRequest,
  MethodOptions,
  StreamMethodOptions,
  GlobalOptions,
  GoogleAuth,
  BodyResponseCallback,
  APIRequestContext,
  APIRequestParams,
} from 'googleapis-common';
import {Readable} from 'stream';

interface PathCheckedAPIRequestParams extends APIRequestParams {
  pathParamPatterns?: {[name: string]: string};
}

/**
 * Check the values bound to URL template path variables. A `.` or `..`
 * segment would be resolved out of the path, so it is rejected. Reserved
 * expansion (`{+name}`) leaves `/`, `?` and `#` unencoded, so those values
 * must also match their discovery pattern, and `?` and `#` are percent-encoded
 * so they stay part of the path.
 */
function checkPathParams(
  parameters: PathCheckedAPIRequestParams
): APIRequestParams {
  const patterns = parameters.pathParamPatterns || {};
  const options = parameters.options || {};
  const context = parameters.context;
  // Same precedence createAPIRequest uses when merging params.
  const values: {[name: string]: unknown} = {};
  [
    context?.google?._options?.params,
    context?._options?.params,
    options.params,
    parameters.params,
  ].forEach(source => {
    Object.keys(source || {}).forEach(key => {
      if (source[key] !== undefined) {
        values[key] = source[key];
      }
    });
  });

  let params = parameters.params;
  const expression = /\{([^}]*)\}/g;
  for (const template of [options.url, parameters.mediaUrl]) {
    let match: RegExpExecArray | null;
    while ((match = expression.exec(String(template || ''))) !== null) {
      const operator = /^[+#./;?&]/.test(match[1]) ? match[1][0] : '';
      if (operator === '?' || operator === '&') {
        continue;
      }
      const reserved = operator === '+' || operator === '#';
      const names = match[1]
        .slice(operator.length)
        .split(',')
        .map(n => n.replace(/(\*|:\d+)$/, ''));
      for (const name of names) {
        // createAPIRequest maps `name_` to `name`, e.g. `resource_`.
        const key = values[`${name}_`] !== undefined ? `${name}_` : name;
        const value = values[key];
        if (value === undefined) {
          continue;
        }
        if (value !== null && typeof value === 'object') {
          throw new Error(`Path parameter "${name}" must be a string.`);
        }
        const text = value === null ? '' : String(value);
        const segments = reserved ? text.split('/') : [text];
        if (segments.some(s => /^(\.|%2e){1,2}$/i.test(s))) {
          throw new Error(
            `Path parameter "${name}" must not contain "." or ".." segments.`
          );
        }
        if (!reserved) {
          continue;
        }
        const pattern = patterns[name];
        if (pattern && !new RegExp(pattern).test(text)) {
          throw new Error(
            `Path parameter "${name}" does not match the pattern "${pattern}".`
          );
        }
        const encoded = text.replace(/\?/g, '%3F').replace(/#/g, '%23');
        if (encoded !== text) {
          params = Object.assign({}, params, {[key]: encoded});
        }
      }
    }
  }
  return params === parameters.params
    ? parameters
    : Object.assign({}, parameters, {params});
}

function createAPIRequest<T>(
  parameters: PathCheckedAPIRequestParams
): GaxiosPromise<T>;
function createAPIRequest<T>(
  parameters: PathCheckedAPIRequestParams,
  callback: BodyResponseCallback<T>
): void;
function createAPIRequest<T>(
  parameters: PathCheckedAPIRequestParams,
  callback?: BodyResponseCallback<T>
): void | GaxiosPromise<T> {
  let checked: APIRequestParams;
  try {
    checked = checkPathParams(parameters);
  } catch (e) {
    const rejected = Promise.reject(e);
    if (callback) {
      rejected.catch(callback);
      return;
    }
    return rejected;
  }
  if (callback) {
    return createUncheckedAPIRequest<T>(checked, callback);
  }
  return createUncheckedAPIRequest<T>(checked);
}

export namespace acceleratedmobilepageurl_v1 {
  export interface Options extends GlobalOptions {
    version: 'v1';
  }

  interface StandardParameters {
    /**
     * Auth client or API Key for the request
     */
    auth?:
      | string
      | OAuth2Client
      | JWT
      | Compute
      | UserRefreshClient
      | BaseExternalAccountClient
      | GoogleAuth;

    /**
     * V1 error format.
     */
    '$.xgafv'?: string;
    /**
     * OAuth access token.
     */
    access_token?: string;
    /**
     * Data format for response.
     */
    alt?: string;
    /**
     * JSONP
     */
    callback?: string;
    /**
     * Selector specifying which fields to include in a partial response.
     */
    fields?: string;
    /**
     * API key. Your API key identifies your project and provides you with API access, quota, and reports. Required unless you provide an OAuth 2.0 token.
     */
    key?: string;
    /**
     * OAuth 2.0 token for the current user.
     */
    oauth_token?: string;
    /**
     * Returns response with indentations and line breaks.
     */
    prettyPrint?: boolean;
    /**
     * Available to use for quota purposes for server-side applications. Can be any arbitrary string assigned to a user, but should not exceed 40 characters.
     */
    quotaUser?: string;
    /**
     * Legacy upload protocol for media (e.g. "media", "multipart").
     */
    uploadType?: string;
    /**
     * Upload protocol for media (e.g. "raw", "multipart").
     */
    upload_protocol?: string;
  }

  /**
   * Accelerated Mobile Pages (AMP) URL API
   *
   * Retrieves the list of AMP URLs (and equivalent AMP Cache URLs) for a given list of public URL(s).
   *
   * @example
   * ```js
   * const {google} = require('googleapis');
   * const acceleratedmobilepageurl = google.acceleratedmobilepageurl('v1');
   * ```
   */
  export class Acceleratedmobilepageurl {
    context: APIRequestContext;
    ampUrls: Resource$Ampurls;

    constructor(options: GlobalOptions, google?: GoogleConfigurable) {
      this.context = {
        _options: options || {},
        google,
      };

      this.ampUrls = new Resource$Ampurls(this.context);
    }
  }

  /**
   * AMP URL response for a requested URL.
   */
  export interface Schema$AmpUrl {
    /**
     * The AMP URL pointing to the publisher's web server.
     */
    ampUrl?: string | null;
    /**
     * The [AMP Cache URL](/amp/cache/overview#amp-cache-url-format) pointing to the cached document in the Google AMP Cache.
     */
    cdnAmpUrl?: string | null;
    /**
     * The original non-AMP URL.
     */
    originalUrl?: string | null;
  }
  /**
   * AMP URL Error resource for a requested URL that couldn't be found.
   */
  export interface Schema$AmpUrlError {
    /**
     * The error code of an API call.
     */
    errorCode?: string | null;
    /**
     * An optional descriptive error message.
     */
    errorMessage?: string | null;
    /**
     * The original non-AMP URL.
     */
    originalUrl?: string | null;
  }
  /**
   * AMP URL request for a batch of URLs.
   */
  export interface Schema$BatchGetAmpUrlsRequest {
    /**
     * The lookup_strategy being requested.
     */
    lookupStrategy?: string | null;
    /**
     * List of URLs to look up for the paired AMP URLs. The URLs are case-sensitive. Up to 50 URLs per lookup (see [Usage Limits](/amp/cache/reference/limits)).
     */
    urls?: string[] | null;
  }
  /**
   * Batch AMP URL response.
   */
  export interface Schema$BatchGetAmpUrlsResponse {
    /**
     * For each URL in BatchAmpUrlsRequest, the URL response. The response might not be in the same order as URLs in the batch request. If BatchAmpUrlsRequest contains duplicate URLs, AmpUrl is generated only once.
     */
    ampUrls?: Schema$AmpUrl[];
    /**
     * The errors for requested URLs that have no AMP URL.
     */
    urlErrors?: Schema$AmpUrlError[];
  }

  export class Resource$Ampurls {
    context: APIRequestContext;
    constructor(context: APIRequestContext) {
      this.context = context;
    }

    /**
     * Returns AMP URL(s) and equivalent [AMP Cache URL(s)](/amp/cache/overview#amp-cache-url-format).
     *
     * @param params - Parameters for request
     * @param options - Optionally override request options, such as `url`, `method`, and `encoding`.
     * @param callback - Optional callback that handles the response.
     * @returns A promise if used with async/await, or void if used with a callback.
     */
    batchGet(
      params: Params$Resource$Ampurls$Batchget,
      options: StreamMethodOptions
    ): GaxiosPromise<Readable>;
    batchGet(
      params?: Params$Resource$Ampurls$Batchget,
      options?: MethodOptions
    ): GaxiosPromise<Schema$BatchGetAmpUrlsResponse>;
    batchGet(
      params: Params$Resource$Ampurls$Batchget,
      options: StreamMethodOptions | BodyResponseCallback<Readable>,
      callback: BodyResponseCallback<Readable>
    ): void;
    batchGet(
      params: Params$Resource$Ampurls$Batchget,
      options:
        | MethodOptions
        | BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>,
      callback: BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
    ): void;
    batchGet(
      params: Params$Resource$Ampurls$Batchget,
      callback: BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
    ): void;
    batchGet(
      callback: BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
    ): void;
    batchGet(
      paramsOrCallback?:
        | Params$Resource$Ampurls$Batchget
        | BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
        | BodyResponseCallback<Readable>,
      optionsOrCallback?:
        | MethodOptions
        | StreamMethodOptions
        | BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
        | BodyResponseCallback<Readable>,
      callback?:
        | BodyResponseCallback<Schema$BatchGetAmpUrlsResponse>
        | BodyResponseCallback<Readable>
    ):
      | void
      | GaxiosPromise<Schema$BatchGetAmpUrlsResponse>
      | GaxiosPromise<Readable> {
      let params = (paramsOrCallback || {}) as Params$Resource$Ampurls$Batchget;
      let options = (optionsOrCallback || {}) as MethodOptions;

      if (typeof paramsOrCallback === 'function') {
        callback = paramsOrCallback;
        params = {} as Params$Resource$Ampurls$Batchget;
        options = {};
      }

      if (typeof optionsOrCallback === 'function') {
        callback = optionsOrCallback;
        options = {};
      }

      const rootUrl =
        options.rootUrl || 'https://acceleratedmobilepageurl.googleapis.com/';
      const parameters = {
        options: Object.assign(
          {
            url: (rootUrl + '/v1/ampUrls:batchGet').replace(
              /([^:]\/)\/+/g,
              '$1'
            ),
            method: 'POST',
          },
          options
        ),
        params,
        requiredParams: [],
        pathParams: [],
        context: this.context,
      };
      if (callback) {
        createAPIRequest<Schema$BatchGetAmpUrlsResponse>(
          parameters,
          callback as BodyResponseCallback<unknown>
        );
      } else {
        return createAPIRequest<Schema$BatchGetAmpUrlsResponse>(parameters);
      }
    }
  }

  export interface Params$Resource$Ampurls$Batchget extends StandardParameters {
    /**
     * Request body metadata
     */
    requestBody?: Schema$BatchGetAmpUrlsRequest;
  }
}
