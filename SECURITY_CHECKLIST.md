# Security Checklist

This checklist covers security best practices for ChatGPT Apps development. Review this before deployment and regularly during development.

## Pre-Deployment Security Checklist

### Authentication & Authorization

- [ ] **OAuth 2.1 implemented** (preferred for user-facing apps)
  - [ ] Dynamic client registration configured
  - [ ] PKCE (Proof Key for Code Exchange) implemented
  - [ ] Token expiration and refresh handled
  - [ ] Reference: [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server)

- [ ] **API keys properly secured** (if using service-to-service auth)
  - [ ] Keys stored in environment variables (never in code)
  - [ ] Keys rotated regularly
  - [ ] Different keys for development/production
  - [ ] Keys have minimal required permissions

- [ ] **Access control implemented**
  - [ ] Least-privilege principle applied
  - [ ] User permissions validated
  - [ ] Rate limiting implemented
  - [ ] Request validation performed

### Input Validation & Sanitization

- [ ] **All user inputs validated**
  - [ ] JSON Schema validation on all tool inputs
  - [ ] Type checking performed
  - [ ] Required fields enforced
  - [ ] Format validation (dates, emails, etc.)

- [ ] **Prompt injection prevention**
  - [ ] User inputs sanitized before processing
  - [ ] No direct concatenation of user input into prompts
  - [ ] Input length limits enforced
  - [ ] Special characters handled safely
  - [ ] Reference: [MCP Security Overview](https://platform.openai.com/docs/mcp/overview)

- [ ] **SQL injection prevention** (if using databases)
  - [ ] Parameterized queries used
  - [ ] No string concatenation in queries
  - [ ] Input sanitization for database operations

### Data Protection

- [ ] **Sensitive data handling**
  - [ ] No sensitive data in tool definitions
  - [ ] No API keys or secrets in tool descriptions
  - [ ] PII (Personally Identifiable Information) handled according to regulations
  - [ ] Data encryption in transit (HTTPS)
  - [ ] Data encryption at rest (if storing data)

- [ ] **Error messages**
  - [ ] No sensitive information leaked in errors
  - [ ] Generic error messages for users
  - [ ] Detailed errors logged server-side only
  - [ ] Stack traces not exposed to clients

- [ ] **Logging security**
  - [ ] No sensitive data in logs
  - [ ] API keys never logged
  - [ ] User PII not logged unnecessarily
  - [ ] Log access restricted

### Server Security

- [ ] **HTTPS enforced**
  - [ ] All endpoints accessible only over HTTPS
  - [ ] HTTP redirects to HTTPS
  - [ ] Valid SSL/TLS certificates
  - [ ] HSTS headers configured

- [ ] **CORS configured correctly**
  - [ ] Only allowed origins can access server
  - [ ] Credentials handled securely
  - [ ] Preflight requests handled properly

- [ ] **Rate limiting**
  - [ ] Implemented to prevent abuse
  - [ ] Per-user/IP limits configured
  - [ ] Appropriate limits for tool calls
  - [ ] Clear error messages when limits exceeded

- [ ] **Dependencies secure**
  - [ ] Dependencies up to date
  - [ ] Known vulnerabilities checked (`npm audit`)
  - [ ] Only trusted packages used
  - [ ] Dependency lock files committed

### Tool Definitions

- [ ] **Tool names and descriptions**
  - [ ] No sensitive information in tool names
  - [ ] Descriptions don't expose implementation details
  - [ ] Clear, user-friendly names (not technical IDs)

- [ ] **JSON Schema validation**
  - [ ] Complete schemas for all inputs
  - [ ] Required fields properly marked
  - [ ] Type constraints enforced
  - [ ] Format validation where applicable

- [ ] **Tool permissions**
  - [ ] Tools have minimal required permissions
  - [ ] Read vs write operations properly scoped
  - [ ] Destructive operations require confirmation

### Component Security

- [ ] **React component security**
  - [ ] No XSS vulnerabilities
  - [ ] User input sanitized before rendering
  - [ ] No dangerous HTML injection
  - [ ] Props validated

- [ ] **Component data**
  - [ ] No sensitive data in component props
  - [ ] Data properly serialized
  - [ ] No client-side secrets

## Development Security Practices

### Code Security

- [ ] **Secrets management**
  - [ ] `.env` files in `.gitignore`
  - [ ] `.env.example` provided (without real values)
  - [ ] Secrets never committed to Git
  - [ ] Different secrets for dev/staging/prod

- [ ] **Code review**
  - [ ] Security-focused code reviews
  - [ ] Authentication logic reviewed
  - [ ] Input validation reviewed
  - [ ] Error handling reviewed

- [ ] **Testing**
  - [ ] Security tests included
  - [ ] Input validation tested
  - [ ] Authentication flows tested
  - [ ] Error cases tested

### Monitoring & Incident Response

- [ ] **Monitoring configured**
  - [ ] Error tracking (Sentry, etc.)
  - [ ] Performance monitoring
  - [ ] Security event logging
  - [ ] Unusual activity alerts

- [ ] **Incident response plan**
  - [ ] Security incident procedures documented
  - [ ] Contact information available
  - [ ] Rollback procedures defined
  - [ ] Communication plan for breaches

## MCP-Specific Security

### MCP Server Security

- [ ] **Trusted servers only**
  - [ ] Only connect to verified MCP servers
  - [ ] Verify server authenticity
  - [ ] Avoid unofficial servers
  - [ ] Reference: [MCP Security Overview](https://platform.openai.com/docs/mcp/overview)

- [ ] **Server communication**
  - [ ] All communication over HTTPS
  - [ ] Server certificates validated
  - [ ] No man-in-the-middle vulnerabilities
  - [ ] Proper timeout handling

- [ ] **Tool execution**
  - [ ] Tools execute with minimal permissions
  - [ ] Sandboxing where possible
  - [ ] Resource limits enforced
  - [ ] Timeout limits set

### Developer Mode Security

- [ ] **Developer Mode awareness**
  - [ ] Understand Developer Mode risks
  - [ ] Only enable when needed
  - [ ] Disable when not in use
  - [ ] Reference: [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)

- [ ] **Testing security**
  - [ ] Test with non-sensitive data
  - [ ] Use test accounts/credentials
  - [ ] Don't test with production data
  - [ ] Clean up test data after testing

## Regular Security Maintenance

### Ongoing Tasks

- [ ] **Weekly**
  - [ ] Review error logs for security issues
  - [ ] Check for dependency updates
  - [ ] Review access logs

- [ ] **Monthly**
  - [ ] Update dependencies
  - [ ] Review and rotate API keys
  - [ ] Security audit of code changes
  - [ ] Review access permissions

- [ ] **Quarterly**
  - [ ] Full security review
  - [ ] Penetration testing (if applicable)
  - [ ] Review and update security policies
  - [ ] Team security training

## Compliance & Privacy

- [ ] **Data privacy**
  - [ ] GDPR compliance (if applicable)
  - [ ] User data handling documented
  - [ ] Privacy policy available
  - [ ] User consent obtained where required

- [ ] **Data retention**
  - [ ] Data retention policies defined
  - [ ] Old data purged regularly
  - [ ] User data deletion supported

- [ ] **Audit trails**
  - [ ] Important actions logged
  - [ ] Logs retained appropriately
  - [ ] Audit logs protected

## Resources

### Official Documentation

- [MCP Security Overview](https://platform.openai.com/docs/mcp/overview)
- [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server)
- [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)
- [App Submission Guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines)

### Additional Resources

- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Development practices
- [CHATGPT_APPS_GUIDE.md](./CHATGPT_APPS_GUIDE.md) - General guidance
- [TOOLS_REFERENCE.md](./TOOLS_REFERENCE.md) - Tools and integrations

## Security Incident Response

If you discover a security vulnerability:

1. **Do not** create a public issue
2. Report privately to security team
3. Document the issue
4. Create a fix
5. Test the fix thoroughly
6. Deploy the fix
7. Monitor for similar issues

## Questions?

- Review the [official MCP Security Overview](https://platform.openai.com/docs/mcp/overview)
- Check [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for development practices
- Consult security best practices for your technology stack

**Remember**: Security is an ongoing process, not a one-time checklist. Regularly review and update your security practices.
