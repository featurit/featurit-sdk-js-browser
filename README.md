# FeaturIT SDK for Javascript/Typescript (Browser version)

Javascript/Typescript client for the FeaturIT Feature Flag management platform.

## Description

This package aims to simplify the integration of the FeaturIT API in a frontend project.

## Getting started

### Dependencies

* fetch
* setInterval
* Object.fromEntries

### Installing

In your package.json directory run

`npm install featurit-sdk-js-browser --save`

### Basic Usage

```javascript
const featurit = new Featurit({
  tenantIdentifier: "my-tenant-subdomain",
  frontendApiKey: "my-frontend-api-key",
  refreshIntervalMinutes: 5,
  sendAnalyticsIntervalMinutes: 1,
  enableAnalytics: true,
  enableTracking: true,
  sendBrowserInfo: true,
});

// Start the syncronization with the FeaturIT API.
await featurit.init();

if (featurit.isActive('MY_FEATURE_NAME')) {
  my_feature_code();
}
```

### Segmentation Usage

This is useful when you want to show different versions of your features
to your users depending on certain attributes.

```javascript
// First we define our UserContext with the attributes 
// we have available in our application.
const myFeaturitUserContext = new DefaultFeaturitUserContext(
  'my-user-id',
  'my-session-id',
  'my-ip-address',
  new Map([
    ['role', 'ADMIN'],
    ['email', 'featurit.tech@gmail.com'],
  ])
);

// Then we can pass it to the Featurit client constructor.
const featurit = new Featurit({
  tenantIdentifier: "my-tenant-subdomain",
  frontendApiKey: "my-frontend-api-key",
  featuritUserContext: myFeaturitUserContext,
  refreshIntervalMinutes: 5,
  sendAnalyticsIntervalMinutes: 1,
  enableAnalytics: true,
  enableTracking: true,
  sendBrowserInfo: true,
});

// Alternatively, we can pass it after constructing
// the Featurit client.

// We should always set the user context before calling
// the init() method.
featurit.setUserContext(myFeaturitUserContext);

// Start the syncronization with the FeaturIT API.
await featurit.init();

if (featurit.isActive('MY_FEATURE_NAME')) {
  if (featurit.version('MY_FEATURE_NAME') == 'v1') {
    my_feature_v1_code();
  } else if (featurit.version('MY_FEATURE_NAME') == 'v2') {
    my_feature_v2_code();
  }
}
```

### Creating a UserContextProvider

In some cases you want to fill the UserContext data once and
forget about it when checking for feature flags.

If that is your case you can implement your own UserContextProvider
and pass it to the Featurit client constructor.

```typescript
// In Typescript
class MyFeaturitUserContextProvider
  implements FeaturitUserContextProvider {

  getContext(): FeaturitUserContext {
    const contextData = get_my_context_data();

    return new DefaultFeaturitUserContext(
      contextData['userId'],
      contextData['sessionId'],
      contextData['ipAddress'],
      new Map([
        ['role', contextData['role']],
        ['email', contextData['email']],
      ])
    );
  }
}

// In Javascript
class MyFeaturitUserContextProvider {

  getContext() {
    contextData = get_my_context_data();

    return new DefaultFeaturitUserContext(
      contextData['userId'],
      contextData['sessionId'],
      contextData['ipAddress'],
      new Map([
        ['role', contextData['role']],
        ['email', contextData['email']],
      ])
    );
  }
}
```

### Event Tracking

In order to track some event in your application, you can add this once the event has happened:

```javascript
// First we define our UserContext with the attributes 
// we have available in our application.
const myFeaturitUserContext = new DefaultFeaturitUserContext(
  'my-user-id',
  'my-session-id',
  'my-ip-address',
  new Map([
    ['role', 'ADMIN'],
    ['email', 'tech@featurit.com'],
  ])
);

// Then we can pass it to the Featurit client constructor.
// It is important to have the enableTracking flag set to true,
// and also you need to choose if you want to send browser information with your event.
const featurit = new Featurit({
  tenantIdentifier: "my-tenant-subdomain",
  frontendApiKey: "my-frontend-api-key",
  featuritUserContext: myFeaturitUserContext,
  refreshIntervalMinutes: 5,
  sendAnalyticsIntervalMinutes: 1,
  enableAnalytics: true,
  enableTracking: true,
  sendBrowserInfo: true,
});

// (OPTIONAL) We can register global properties that will be sent with every
// Person and Tracking Event from now on.
featurit.register("my-global-property", "my-global-property-value");

// This line will register the current FeaturitUserContext and link it to all the 
// following tracking events.
featurit.trackPerson();

// This will start to periodically send to the server the tracking information.
await featurit.init();

// The track method will be used to send a new tracking event to the server.
// We can add as many properties to our events as we want.

// But always make sure the properties don't start with an _underscore,
// as it is for reserved keywords.
featurit.track("my-event-name", {
  "my-event-property": "my-property-value",
});

// (OPTIONAL) Sometimes we want the event to be sent inmediately to the server,
// If so, we can use the following line:
featurit.flush();
```

### Custom API URL (Relay Proxy)

By default the SDK gets the flags from `https://my-tenant-subdomain.featurit.com/api/v1`.
If you run a relay proxy, the SDK can get the flags from it and fall back to FeaturIT when the relay fails.
The URL must include the API version path; the SDK appends the frontend API key and the endpoint.

```javascript
const featurit = new Featurit({
  tenantIdentifier: "my-tenant-subdomain",
  frontendApiKey: "my-frontend-api-key",
  apiUrl: "https://relay.example.com/api/v1",
});

// Flags: https://relay.example.com/api/v1/my-frontend-api-key/feature-flags/segmented,
// then FeaturIT if the relay fails.
```

- The SDK always asks the API URL first.
- A network error, a timeout or a `5xx` from the API URL: the SDK asks FeaturIT.
- A `4xx` from the API URL: the SDK keeps the last flags it stored, without asking FeaturIT.
- When the API URL does not answer, each refresh waits for the timeout of the browser before asking FeaturIT.
- Analytics and tracking always go to FeaturIT, never to the API URL.

If `apiUrl` is not set, or is an empty string, the SDK asks FeaturIT only.
The tenant identifier is still required with an API URL: FeaturIT is the fallback, and analytics and tracking use it.

The API URL must be an absolute `http` or `https` URL with a host; otherwise the constructor throws an `Error`.

Use `https://` in production: browsers block `http://` requests from `https://` pages (mixed content).
The relay must allow CORS requests from your site, because they are sent from the browser.

### Authors

FeaturIT

https://www.featurit.com

tech@featurit.com