/// <reference path="./.sst/platform/config.d.ts" />

/**
 * Infraestructura de SEA en AWS (SST v4, Pulumi AWS v7). Región eu-south-2
 * (España): los datos no salen de la UE. Guía: DEPLOY.md.
 *
 * Variables de despliegue (en el entorno o en .env, ver .env.example):
 * - SEA_DOMAIN          dominio de la web (obligatorio en `production`)
 * - SEA_EMAIL_DOMAIN    dominio remitente en SES (por defecto, SEA_DOMAIN)
 * - SEA_SES_REGION      región de SES si no es eu-south-2
 * - SEA_COGNITO_SES     `1` cuando el dominio de SES ya esté verificado:
 *                       Cognito manda los códigos por SES y no por su cupo.
 * - SEA_ADMIN_EMAILS    correos (coma) que reciben las solicitudes de club
 */
const REGION = 'eu-south-2';

export default $config({
  app(input) {
    return {
      name: 'sea',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      protect: input?.stage === 'production',
      home: 'aws',
      providers: { aws: { region: REGION } },
    };
  },
  async run() {
    const isProd = $app.stage === 'production';
    const domain = process.env.SEA_DOMAIN || undefined;
    const emailDomain = process.env.SEA_EMAIL_DOMAIN || domain;
    const sesRegion = process.env.SEA_SES_REGION || REGION;
    const adminEmails = process.env.SEA_ADMIN_EMAILS ?? '';
    if (isProd && !domain) throw new Error('production necesita SEA_DOMAIN (CORS y dominio de la web).');

    /* --- Datos: tabla única (infra/data-model.md) ------------------------ */
    const table = new sst.aws.Dynamo('Data', {
      fields: {
        pk: 'string',
        sk: 'string',
        gsi1pk: 'string',
        gsi1sk: 'string',
        gsi2pk: 'string',
        gsi2sk: 'string',
      },
      primaryIndex: { hashKey: 'pk', rangeKey: 'sk' },
      globalIndexes: {
        gsi1: { hashKey: 'gsi1pk', rangeKey: 'gsi1sk' },
        gsi2: { hashKey: 'gsi2pk', rangeKey: 'gsi2sk' },
      },
      // RGPD: solicitudes de club rechazadas caducan a los 90 días.
      ttl: 'expiresAt',
      deletionProtection: isProd,
      transform: {
        table: (args) => {
          args.pointInTimeRecovery = { enabled: isProd };
        },
      },
    });

    /* --- Correo (SES) ----------------------------------------------------- */
    const sesProvider = sesRegion !== REGION ? new aws.Provider('SesRegion', { region: sesRegion }) : undefined;
    const email = emailDomain
      ? new sst.aws.Email('Email', { sender: emailDomain }, sesProvider ? { provider: sesProvider } : undefined)
      : undefined;
    const fromAddress = emailDomain ? `SEA <no-responder@${emailDomain}>` : '';

    /* --- Auth: Cognito, sin contraseña (USER_AUTH + EMAIL_OTP) ------------ */
    const userPool = new sst.aws.CognitoUserPool('Auth', {
      usernames: ['email'],
      transform: {
        userPool: (args) => {
          // EMAIL_OTP necesita el plan Essentials. PASSWORD siempre va en la lista
          // (Cognito lo exige), pero el cliente web solo usa EMAIL_OTP.
          args.userPoolTier = 'ESSENTIALS';
          args.signInPolicy = { allowedFirstAuthFactors: ['PASSWORD', 'EMAIL_OTP'] };
          args.autoVerifiedAttributes = ['email'];
          args.adminCreateUserConfig = { allowAdminCreateUserOnly: false };
          args.accountRecoverySetting = { recoveryMechanisms: [{ name: 'verified_email', priority: 1 }] };
          args.deletionProtection = isProd ? 'ACTIVE' : 'INACTIVE';
          if (email && process.env.SEA_COGNITO_SES === '1') {
            args.emailConfiguration = {
              emailSendingAccount: 'DEVELOPER',
              sourceArn: email.nodes.identity.arn,
              fromEmailAddress: fromAddress,
            };
          }
        },
      },
    });

    const webClient = userPool.addClient('Web', {
      transform: {
        client: (args) => {
          args.generateSecret = false;
          args.explicitAuthFlows = ['ALLOW_USER_AUTH', 'ALLOW_REFRESH_TOKEN_AUTH'];
          args.preventUserExistenceErrors = 'ENABLED';
          args.enableTokenRevocation = true;
          args.idTokenValidity = 60;
          args.accessTokenValidity = 60;
          args.refreshTokenValidity = 30;
          args.tokenValidityUnits = { idToken: 'minutes', accessToken: 'minutes', refreshToken: 'days' };
        },
      },
    });

    new aws.cognito.UserGroup('GroupAdmin', {
      userPoolId: userPool.id,
      name: 'admin',
      description: 'Equipo de SEA: revisa solicitudes y publica contenido.',
      precedence: 1,
    });
    new aws.cognito.UserGroup('GroupClubLead', {
      userPoolId: userPool.id,
      name: 'club_lead',
      description: 'Responsables de un club: gestionan sus eventos.',
      precedence: 10,
    });

    /* --- API: HTTP API + Lambda ------------------------------------------- */
    const origins = domain
      ? [`https://${domain}`, `https://www.${domain}`, ...(isProd ? [] : ['http://localhost:4321'])]
      : ['*'];

    const api = new sst.aws.ApiGatewayV2('Api', {
      cors: {
        allowOrigins: origins,
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: '1 day',
      },
      transform: {
        // Límite de peticiones para toda la API (HTTP API no limita por IP).
        stage: (args) => {
          args.defaultRouteSettings = { throttlingBurstLimit: 50, throttlingRateLimit: 20 };
        },
      },
    });

    const fn = (handler: string, opts: { email?: boolean } = {}) => ({
      handler,
      runtime: 'nodejs22.x' as const,
      architecture: 'arm64' as const,
      memory: '256 MB' as const,
      timeout: '10 seconds' as const,
      link: opts.email && email ? [table, email] : [table],
      environment: {
        SEA_TABLE: table.name,
        // Destino de las redirecciones de los formularios sin JS.
        ...(domain ? { SEA_SITE_URL: `https://${domain}` } : {}),
        ...(opts.email
          ? {
              SEA_EMAIL_FROM: fromAddress,
              SEA_EMAIL_CONFIG_SET: email ? email.configSet : '',
              SEA_SES_REGION: sesRegion,
              SEA_ADMIN_EMAILS: adminEmails,
            }
          : {}),
      },
      permissions: opts.email ? [{ actions: ['ses:SendEmail', 'ses:SendRawEmail'], resources: ['*'] }] : [],
    });

    const authorizer = api.addAuthorizer({
      name: 'cognito',
      jwt: {
        issuer: $interpolate`https://cognito-idp.${REGION}.amazonaws.com/${userPool.id}`,
        audiences: [webClient.id],
      },
    });
    const auth = { jwt: { authorizer: authorizer.id } };

    api.route('POST /members', fn('functions/members.create'));
    api.route('POST /clubs', fn('functions/clubs.apply', { email: true }));
    api.route('POST /events/{id}/rsvp', fn('functions/rsvp.create'), { auth });
    api.route('DELETE /events/{id}/rsvp', fn('functions/rsvp.remove'), { auth });
    api.route('GET /me', fn('functions/me.get'), { auth });
    api.route('PUT /me/saved-clubs/{clubId}', fn('functions/me.saveClub'), { auth });
    api.route('DELETE /me/saved-clubs/{clubId}', fn('functions/me.unsaveClub'), { auth });

    /* --- Web: Astro en S3 + CloudFront, SSR en Lambda --------------------- */
    const site = new sst.aws.Astro('Web', {
      path: '.',
      link: [table],
      domain: domain ? { name: domain, redirects: [`www.${domain}`] } : undefined,
      // Llegan al `astro build` y a la Lambda de SSR.
      environment: {
        SEA_ADAPTER: 'sst',
        SEA_DATA: 'dynamo',
        SEA_TABLE: table.name,
        SEA_AWS_REGION: REGION,
        PUBLIC_AWS_REGION: REGION,
        PUBLIC_COGNITO_USER_POOL_ID: userPool.id,
        PUBLIC_COGNITO_CLIENT_ID: webClient.id,
        PUBLIC_API_URL: api.url,
      },
      server: { runtime: 'nodejs22.x', architecture: 'arm64', memory: '512 MB' },
    });

    return {
      site: site.url,
      api: api.url,
      table: table.name,
      userPoolId: userPool.id,
      userPoolClientId: webClient.id,
      region: REGION,
    };
  },
});
