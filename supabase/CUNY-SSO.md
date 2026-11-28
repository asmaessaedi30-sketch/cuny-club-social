# CUNY Login setup

1. Work with CUNY CIS Identity and Access Management to register the Supabase project as a SAML service provider for Club Social Hub. Use Supabase's project SAML metadata and assertion consumer service URL. Use the production CUNY identity provider metadata supplied for this registration and map the CUNY-asserted email to Supabase's email attribute.
2. Enable SAML SSO on the Supabase project and register the CUNY provider. In Supabase Auth URL Configuration, allow the exact deployed Hub URL, including its path and trailing slash if present. For local testing, also allow the exact local Hub URL. The Hub sends its own current page path as the return URL and exchanges the callback code using PKCE.
3. Apply `schema.sql` to the project and configure the same provider UUID in the database and frontend. Use an administrative SQL session to set the database UUID.

   ```sql
   INSERT INTO hub_private.cuny_sso (provider_id)
   VALUES ('replace-with-the-cuny-provider-uuid')
   ON CONFLICT (singleton) DO UPDATE SET provider_id = EXCLUDED.provider_id;
   ```

4. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_CUNY_SSO_PROVIDER_ID` from `.env.example` in the frontend build environment. Rebuild and deploy.
5. Verify that each assigned profile's email matches the exact email CUNY asserts for that account. An institutional mailbox and a CUNY Login username may differ. Update the existing profile to use the asserted email before testing leadership with that account. Assign `LEADER` with the appropriate `associated_club_id` for each club, or `ADMIN` for platform administrators. A verified CUNY user without an elevated assignment lands in Student Discovery.

Test with a signed-out browser, a general CUNY member, a club leader, and an administrator. Verify the redirect back to the Hub, the leader's club scope, direct links to restricted dashboards, and sign-out. Sign-out ends the Hub session. An active institutional CUNY browser session may complete a later sign-in without asking for credentials again.

- [CUNY SAML service provider integration guide](https://www.york.cuny.edu/it/projects/saml-service-provider-integration-guide-v11-2.pdf/%40%40download/file)
- [Supabase project SAML setup](https://supabase.com/docs/guides/auth/enterprise-sso/auth-sso-saml)
