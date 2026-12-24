/*
    Nodics - Enterprise Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.installer/test/installer.contract.test
 * @description Checks installer command behavior and workspace boundaries against the shipped installer.
 * @layer test
 * @owner nodics.installer
 * @override Extend the assertions when changing journey selection or the files the installer may write.
 */
'use strict';

const assert = require('node:assert');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const installer = require('../src/installer');

test('backend configuration delegates to framework tooling without writing environment or frontend catalogues', () => {
    const calls = [];
    const service = { ...installer,
        upsertEnvFile: () => { throw new Error('Backend environment file must not be written'); },
        runProjectCommand: (...args) => { calls.push(args); return { status: 'passed' }; }
    };
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'installer-cli-'));
    const options = { workspace, application: { projectPath: path.join(workspace, 'partner.backend') } };
    assert.throws(() => service.configureApplicationProject({}, options), /Project-local Nodics CLI unavailable/);
    assert.equal(calls.length, 0);
    const bin = path.join(options.application.projectPath, 'node_modules', '.bin');
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(path.join(bin, process.platform === 'win32' ? 'nodics.cmd' : 'nodics'), '', { mode: 0o755 });
    service.configureApplicationProject({}, options);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1], 'project:validate');
    assert.deepEqual(calls[0][4], { NODICS_FRAMEWORK_ROOT: path.join(workspace, 'nodics.ai') });
    assert.equal(installer.appendProjectEnvRoot, undefined);
});

test('site port planning uses installer expansion evidence without backend frontend topology', () => {
    const service = { ...installer,
        readEvidence: () => ({ entries: [{ action: 'add-site', frontendPort: 3400 },
            { action: 'add-module', frontendPort: 9000 }] }),
        expectedUrls: () => ({ axis: 'http://localhost:3100', commerceSite: 'http://localhost:3300' })
    };
    assert.equal(service.nextFrontendPort({ workspace: '/tmp/customer-workspace' }), 3500);
    assert.equal(installer.axisRuntimeCommand, undefined);
    assert.equal(installer.axisRuntimeEnvironment, undefined);
});

const repoRoot = path.resolve(__dirname, '..');

test('repository keeps the standard non-runtime Nodics module shape', async () => {
    const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    const nodicsRoot = require('../nodics');
    assert.equal(packageJson.name, '@nodics/installer');
    assert.equal(packageJson.main, 'nodics.js');
    assert.equal(packageJson.version, '0.7.2');
    assert.equal(packageJson.repository.url, 'git+https://github.com/Nodics/nodics.installer.git');
    assert.equal(packageJson.publishConfig.access, 'public');
    assert.equal(packageJson.scripts['publish:check'], 'npm test && npm run pack:check');
    assert.equal(packageJson.scripts['smoke:remote'], 'node scripts/remote-npx-smoke.js');
    assert(packageJson.files.includes('docs/'));
    assert(packageJson.files.includes('scripts/'));
    assert.equal(packageJson.nodics.kind, 'tooling');
    assert.equal(packageJson.nodics.displayName, 'Nodics Installer');
    assert.equal(packageJson.nodics.runtimeModule, false);
    assert.equal(packageJson.nodics.loadableByNodicsModuleLoader, undefined);
    assert.equal(packageJson.nodics.runtime, undefined);
    assert(fs.existsSync(path.join(repoRoot, 'nodics.js')));
    assert(fs.existsSync(path.join(repoRoot, 'config', 'properties.js')));
    assert(fs.existsSync(path.join(repoRoot, 'config', 'prescripts.js')));
    assert(fs.existsSync(path.join(repoRoot, 'config', 'postscripts.js')));
    assert.equal(await nodicsRoot.init({}), true);
    assert.equal(await nodicsRoot.postInit({}), true);
});

test('documentation preserves AI tool repository entry path', () => {
    const requiredClauses = [
        'Codex',
        'Claude Code',
        'GitHub Copilot',
        'repository URL',
        'does not need',
        'local customer workspace',
        'npx',
        'governed bootstrap contracts',
        'active plan'
    ];
    [
        'AGENTS.md',
        'README.md',
        'docs/enterprise-readiness.md'
    ].forEach(relativePath => {
        const content = fs.readFileSync(path.join(repoRoot, relativePath), 'utf8').replace(/\s+/g, ' ');
        requiredClauses.forEach(clause => {
            assert(content.includes(clause), relativePath + ' must preserve AI entry guidance: ' + clause);
        });
    });
});

test('approved Application Builder scope avoids extra business descriptors', () => {
    const scope = fs.readFileSync(path.join(repoRoot, 'docs', 'application-builder-scope.md'), 'utf8');
    const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
    const agents = fs.readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf8');
    [scope, readme, agents].forEach(content => {
        assert.match(content, /nodics\.solution\.json/);
        assert.match(content, /nodics\.project\.json/);
        assert.match(content, /Application Builder contract/);
    });
    assert.match(scope, /must not introduce a new business solution descriptor/);
    assert.match(scope, /setup constraints only/);
});

test('creates an executable beginner local setup plan', () => {
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--mode=node',
        '--apps=axis',
        '--accelerator=apparel',
        '--release=development'
    ]);
    const plan = installer.createSetupPlan(options);
    assert.equal(plan.contractVersion, 1);
    assert.equal(plan.operation, 'local-setup-plan');
    assert.equal(plan.dryRun, true);
    assert.equal(plan.writePerformed, false);
    assert.equal(plan.executionSupported, true);
    assert.equal(plan.installer.packageName, '@nodics/installer');
    assert.equal(plan.installer.version, '0.7.2');
    assert.equal(plan.installer.bootstrapCommand, 'npx github:Nodics/nodics.installer');
    assert.equal(plan.beginnerChoices.environmentProfile.code, 'local-dev');
    assert.equal(plan.beginnerChoices.acceptanceProfile.code, 'standard');
    assert.equal(plan.beginnerChoices.releaseChannel, 'development');
    assert.equal(plan.beginnerChoices.application.name, 'Acme');
    assert.equal(plan.beginnerChoices.application.code, 'acme');
    assert.equal(plan.beginnerChoices.application.projectPath, '/tmp/nodicsRoot/acme.startio');
    assert.equal(plan.beginnerChoices.application.coreModuleName, 'acmeCore');
    assert.equal(plan.beginnerChoices.application.apiModuleName, 'acmeApi');
    assert.equal(plan.beginnerChoices.application.integrationModuleName, 'acmeInt');
    assert.equal(plan.beginnerChoices.application.localEnvironmentName, 'acmeLocal');
    assert.equal(plan.beginnerChoices.application.dockerLocalEnvironmentName, 'acmeDockerLocal');
    assert.equal(plan.beginnerChoices.application.dockerComposeProjectName, 'nodics-acme-docker-local');
    assert.equal(plan.beginnerChoices.application.dockerBackendImageName, 'nodics/acme-backend');
    assert.equal(plan.beginnerChoices.application.companySitePath, '/tmp/nodicsRoot/acme.web');
    assert.equal(plan.beginnerChoices.application.commerceSitePath, '/tmp/nodicsRoot/acme.apparel');
    assert.equal(plan.initialProvisioning.scope, 'first-local-environment');
    assert.equal(plan.initialProvisioning.environment, 'acmeLocal');
    assert.deepEqual(plan.initialProvisioning.modules, ['acmeCore', 'acmeApi', 'acmeInt']);
    assert.deepEqual(plan.initialProvisioning.sites, ['acme.web', 'acme.apparel']);
    assert.deepEqual(plan.initialProvisioning.laterExpansion, ['add-environment', 'add-module', 'add-site']);
    assert.deepEqual(plan.vendorRepositoryPolicy.repositories, ['nodics.ai', 'nodics.axis']);
    assert.match(plan.vendorRepositoryPolicy.reason, /upgrades and migrations/);
    assert(plan.safetyRules.some(rule => rule.includes('nodics.ai') && rule.includes('nodics.axis')));
    assert.equal(plan.supportMatrix.node.recommended, '22.x or 24.x');
    assert.equal(plan.jsonContracts.preflight, 1);
    assert.equal(plan.jsonContracts.health, 1);
    assert.equal(plan.workspaceConflictReport.status, 'passed');
    assert(plan.workspaceManifestPath.endsWith('.nodics-workspace.json'));
    assert.equal(plan.osDependencyGuidance.macos.packageManager, 'Homebrew');
    assert.match(plan.enterprisePolicy.remoteNpxSmokeCommand, /smoke:remote/);
    assert(plan.serviceDependencyGraph.some(entry => entry.service === 'axis' && entry.dependsOn.includes('platform')));
    assert(plan.portPlan.some(entry => entry.code === 'platform' && entry.port === 4300));
    assert.deepEqual(plan.portPlan.filter(item => item.port >= 4300).map(item => item.port).sort(),
        [4300, 4312, 4314, 4330, 4350, 4352, 4370]);
    assert.equal(plan.serviceDependencyGraph.some(entry => entry.service === 'engagement'), false);
    assert.match(plan.serviceDependencyGraph.find(entry => entry.service === 'process').reason, /engagementApi/);
    for (const key of ['axisPath', 'companySitePath', 'commerceSitePath']) {
        assert.ok(plan.beginnerNextSteps.some(step => step.includes('npm run dev in ' + options.application[key])));
    }
    assert(plan.runtimeHealthPlan.some(entry => entry.code === 'axis'));
    assert.equal(plan.databaseLifecyclePolicy.destructiveReset, false);
    assert.equal(plan.installStrategy.lockfileCommand, 'npm ci');
    assert.equal(plan.enterprisePolicy.telemetry, 'Installer evidence records local timings and failure categories only; it does not send telemetry.');
    assert.equal(plan.recovery.cleanupAction, 'cleanup-workspace');
    assert.equal(plan.recovery.backupAction, 'backup');
    assert.equal(plan.recovery.rollbackAction, 'rollback');
    assert.equal(plan.enterprisePolicy.policyPackContract, 'Setup constraint file only; not a business descriptor or builder source of truth.');
    assert.equal(plan.generatedFilePolicy.vendorOwned[0], 'nodics.ai');
    assert.equal(plan.customerCustomizationMap.backendModules, 'acme.startio/modules');
    assert(plan.beginnerNextSteps.some(step => step.includes('Do not change nodics.ai or nodics.axis')));
    assert.deepEqual(plan.accelerator.domains, ['common', 'apparel']);
    assert(plan.repositories.some(repository => repository.name === 'nodics.ai'));
    assert(plan.repositories.some(repository => repository.name === 'acme.startio'));
    assert(plan.repositories.some(repository => repository.name === 'nodics.axis'));
    assert(plan.repositories.some(repository => repository.name === 'acme.web'));
    assert(plan.repositories.some(repository => repository.name === 'acme.apparel'));
    assert.equal(plan.repositories.find(repository => repository.name === 'acme.apparel').targetPath,
        '/tmp/nodicsRoot/acme.apparel');
    assert.equal(plan.repositories.find(repository => repository.code === 'commerce-site').repository,
        'https://github.com/Nodics/nodics.agora.apparel.git');
    assert.equal(installer.selectedRepositories({ ...options, cloneMode: 'ssh' })
        .find(repository => repository.code === 'commerce-site').repository,
        'git@github.com:Nodics/nodics.agora.apparel.git');
    assert.equal(Object.prototype.propertyIsEnumerable.call(
        plan.repositories.find(repository => repository.name === 'acme.startio'), 'repository'), false);
    assert(!JSON.stringify(plan).includes('nodics.kickoff'));
    assert(!JSON.stringify(plan).includes('nodics.agora'));
    assert(!JSON.stringify(plan).includes('nodics.nexus'));
    assert(plan.commands.some(command => command.stage === 'preflight' && command.command === 'nodics project:run topology:preflight'));
    assert(plan.commands.some(command => command.stage === 'start' && command.command === 'nodics project:run topology:start'));
    assert(!plan.commands.some(command => command.stage === 'initialize' && command.command.includes('acceptance:')));
    assert.deepEqual(installer.runGuidedInitialization(options).commands, []);
    const demo = installer.createSetupPlan({ ...options, environmentProfile: 'local-demo' });
    assert(demo.commands.some(command => command.stage === 'initialize' &&
        command.command === 'nodics project:run acceptance:media-seed --scope=website --execute' &&
        command.env.NODICS_NEXUS_MEDIA_IMPORT_ONLINE === 'false'));
    assert(demo.commands.some(command => command.stage === 'initialize' &&
        command.command === 'nodics project:run acceptance:media-seed --scope=commerce --execute'));
    assert(demo.commands.some(command => command.stage === 'initialize' &&
        command.command === 'nodics project:run acceptance:guided-initialization --execute'));
    assert.equal(plan.expectedUrls.axis, 'http://localhost:3100');
    assert.equal(plan.expectedUrls.companySite, 'http://localhost:3200');
    assert.equal(plan.expectedUrls.commerceSite, 'http://localhost:3300');
    assert.equal(plan.evidencePath, '/tmp/nodicsRoot/.nodics-installer/setup-evidence.json');
});

test('enterprise options support acceptance profiles environment profiles and release channels', () => {
    const stable = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--release-channel=stable',
        '--acceptance-profile=full',
        '--environment-profile=local-qa',
        '--fresh-data',
        '--alternate-ports'
    ]);
    const explicit = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--release-channel=stable',
        '--release=release-2026.08'
    ]);
    const plan = installer.createSetupPlan(stable);
    assert.equal(stable.release, 'master');
    assert.equal(explicit.release, 'release-2026.08');
    assert.equal(plan.beginnerChoices.acceptanceProfile.code, 'full');
    assert.equal(plan.beginnerChoices.environmentProfile.code, 'local-qa');
    assert.equal(plan.databaseLifecyclePolicy.destructiveReset, true);
    assert(plan.portPlan.every(entry => entry.alternatePort === entry.port + 100));
});

test('defaults backend project code to a specific application identity', () => {
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme'
    ]);
    assert.equal(options.application.projectName, 'acme.startio');
    assert.equal(options.application.projectPath, '/tmp/nodicsRoot/acme.startio');
    assert.equal(options.application.companySiteName, 'acme.web');
    assert.equal(options.application.companySitePath, '/tmp/nodicsRoot/acme.web');
    assert.equal(options.application.commerceSiteName, 'acme.commerce');
    assert.equal(options.application.commerceSitePath, '/tmp/nodicsRoot/acme.commerce');
});

function prepareDockerProject(options) {
    const project = options.application.projectPath;
    installer.writeJsonFile(path.join(project, 'package.json'), { scripts: {
        'docker-local:preflight': 'preflight', 'docker-local:build': 'build', 'docker-local:start': 'start'
    } });
    installer.writeJsonFile(path.join(project, 'envs', options.application.dockerLocalEnvironmentName, 'package.json'), {});
}

test('offers Docker only for an explicit project with the environment and commands', () => {
    const options = installer.parseOptions([
        '--workspace=' + fs.mkdtempSync(path.join(os.tmpdir(), 'installer-docker-')),
        '--mode=docker',
        '--application-name=Retail Portal',
        '--apps=axis',
        '--accelerator=common'
    ]);
    assert.throws(() => installer.createSetupPlan(options), /Docker Local is unavailable/);
    assert.equal(installer.getQuestionnaireFields().find(item => item.name === 'mode').fixed, true);
    prepareDockerProject(options);
    const plan = installer.createSetupPlan(options);
    assert.throws(() => installer.createSetupPlan({ ...options, acceptance: true }), /Docker Local is unavailable/);
    assert(plan.prerequisites.find(check => check.code === 'docker').required);
    assert(plan.commands.some(command => command.command === 'npm run docker-local:preflight'));
    assert.equal(plan.expectedUrls.axis, 'http://localhost:4100');
    assert.equal(plan.expectedUrls.companySite, 'http://localhost:4200');
    assert.equal(plan.expectedUrls.commerceSite, 'http://localhost:4300');
    assert.equal(plan.initialProvisioning.environment, 'retailPortalDockerLocal');
    assert(!Object.prototype.hasOwnProperty.call(plan.expectedUrls, 'nexus'));
    assert(!Object.prototype.hasOwnProperty.call(plan.expectedUrls, 'agora'));
});

test('accelerators do not add branded frontend applications', () => {
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Apparel Store',
        '--apps=axis',
        '--accelerator=apparel'
    ]);
    assert.deepEqual(options.apps, ['axis']);
    assert.equal(options.application.code, 'apparel-store');
});

test('beginner execution flags select matching execution levels', () => {
    assert.equal(installer.parseOptions(['--start']).executionLevel, 'start');
    assert.equal(installer.parseOptions(['--action=start']).executionLevel, 'start');
    assert.equal(installer.parseOptions(['--action=initialize']).executionLevel, 'initialize');
    assert.equal(installer.parseOptions(['--action=acceptance']).executionLevel, 'acceptance');
    assert.equal(installer.parseOptions(['--action=acceptance']).acceptance, true);
    assert.equal(installer.parseOptions(['--initialize']).executionLevel, 'initialize');
    assert.equal(installer.parseOptions(['--acceptance']).executionLevel, 'acceptance');
    assert.equal(installer.parseOptions(['--execution-level=download', '--start']).executionLevel, 'download');
});

test('rejects unsafe or deferred execution paths', () => {
    assert.throws(() => installer.createSetupPlan(installer.parseOptions(['--journey=project'])),
        /custom project journey is documented but deferred/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=execute'
    ])), /requires --yes/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=stop'
    ])), /requires --yes/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=' + os.homedir()
    ])), /not the filesystem root or home directory/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--apps=axis,nexus'
    ])), /Customer-facing apps are named with --application-name/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--project-name=acme.project'
    ])), /Backend project name must be specific/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=add-environment',
        '--yes'
    ])), /add-environment requires --environment-name/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=add-module',
        '--yes'
    ])), /add-module requires --module-name/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=add-site',
        '--yes'
    ])), /add-site requires --site-name/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=add-module',
        '--yes',
        '--module-name=nodics.ai'
    ])), /vendor-owned repositories/);
    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--action=add-site',
        '--yes',
        '--site-name=nodics.axis'
    ])), /vendor-owned repositories/);
});

test('questionnaire answers merge into normal options', async () => {
    const baseOptions = installer.parseOptions(['--action=questionnaire', '--json']);
    const options = await installer.runQuestionnaire(baseOptions, {
        journey: 'reference',
        applicationName: 'Customer Outlet',
        projectName: 'customer-outlet.portal',
        companySiteName: 'customer-outlet.web',
        commerceSiteName: 'customer-outlet.commerce',
        workspace: '/tmp/nodicsQuestionnaire',
        mode: 'docker',
        apps: 'axis',
        accelerator: 'apparel',
        cloneMode: 'ssh',
        release: 'master'
    });
    assert.equal(options.action, 'questionnaire');
    assert.equal(options.application.name, 'Customer Outlet');
    assert.equal(options.application.code, 'customer-outlet');
    assert.equal(options.application.projectName, 'customer-outlet.portal');
    assert.equal(options.application.coreModuleName, 'customerOutletCore');
    assert.equal(options.application.apiModuleName, 'customerOutletApi');
    assert.equal(options.application.integrationModuleName, 'customerOutletInt');
    assert.equal(options.application.localEnvironmentName, 'customerOutletLocal');
    assert.equal(options.application.dockerLocalEnvironmentName, 'customerOutletDockerLocal');
    assert.equal(options.application.companySiteName, 'customer-outlet.web');
    assert.equal(options.application.commerceSiteName, 'customer-outlet.commerce');
    assert.equal(options.workspace, '/tmp/nodicsQuestionnaire');
    assert.equal(options.mode, 'docker');
    assert.deepEqual(options.apps, ['axis']);
    assert.equal(options.cloneMode, 'ssh');
    assert.equal(options.release, 'master');
});

test('policy pack constrains setup choices without becoming a solution descriptor', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-policy-'));
    const policyPath = path.join(workspace, 'policy.json');
    installer.writeJsonFile(policyPath, {
        allowedAccelerators: ['apparel'],
        allowedModes: ['node'],
        requiredApps: ['axis'],
        allowedReleases: ['development'],
        defaults: {
            applicationName: 'Policy Acme',
            accelerator: 'apparel',
            mode: 'node',
            workspace
        }
    });
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Policy Acme',
        '--accelerator=apparel',
        '--policy-pack=' + policyPath
    ]);
    const plan = installer.createSetupPlan(options);
    assert.equal(plan.enterpriseOptions.policyPackStatus, 'passed');
    assert.match(plan.enterprisePolicy.policyPackContract, /not a business descriptor/);

    assert.throws(() => installer.createSetupPlan(installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Policy Acme',
        '--accelerator=common',
        '--policy-pack=' + policyPath
    ])), /not allowed by policy/);

    const questionnaire = await installer.runQuestionnaire(installer.parseOptions([
        '--action=questionnaire',
        '--policy-pack=' + policyPath
    ]), {
        journey: 'reference',
        applicationName: 'Policy Acme',
        projectName: 'policy-acme.startio',
        commerceSiteName: 'policy-acme.apparel',
        companySiteName: 'policy-acme.web',
        workspace,
        cloneMode: 'https',
        release: 'development'
    });
    assert.equal(questionnaire.accelerator, 'apparel');
    assert.equal(questionnaire.mode, 'node');
    assert.deepEqual(questionnaire.apps, ['axis']);
});

test('bare interactive startup asks guided questions', () => {
    const options = installer.parseOptions([]);
    assert.equal(installer.shouldRunStartupQuestionnaire([], options, {
        input: { isTTY: true },
        output: { isTTY: true }
    }), true);
    assert.equal(installer.shouldRunStartupQuestionnaire(['--action=plan'], installer.parseOptions(['--action=plan']), {
        input: { isTTY: true },
        output: { isTTY: true }
    }), false);
    assert.equal(installer.shouldRunStartupQuestionnaire(['--json'], installer.parseOptions(['--json']), {
        input: { isTTY: true },
        output: { isTTY: true }
    }), false);
    assert.equal(installer.shouldRunStartupQuestionnaire([], options, {
        input: { isTTY: false },
        output: { isTTY: true }
    }), false);
});

test('preflight reports command and port checks without mutating repositories', async () => {
    const workspace = path.join(os.tmpdir(), 'nodics-installer-preflight-test');
    const options = installer.parseOptions(['--workspace=' + workspace, '--action=preflight', '--apps=axis']);
    const plan = installer.createSetupPlan(options);
    const result = await installer.preflight(plan, options);
    assert.equal(result.operation, 'local-setup-preflight');
    assert(result.checks.some(check => check.code === 'node'));
    assert(result.checks.some(check => check.code === 'npm'));
    assert(result.checks.some(check => check.code === 'git'));
    assert(result.checks.some(check => check.code === 'docker' && check.status === 'skipped'));
    assert(result.checks.some(check => check.code === 'workspace-parent'));
    assert(!fs.existsSync(path.join(workspace, 'nodics.ai')));
});

test('docker preflight requires a running Docker daemon', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-docker-preflight-test-'));
    const options = installer.parseOptions(['--workspace=' + workspace, '--mode=docker', '--action=preflight']);
    prepareDockerProject(options);
    const plan = installer.createSetupPlan(options);
    const service = {
        ...installer,
        runCommand: (executable, args) => {
            if (executable === 'docker' && args[0] === 'info') {
                return {
                    command: 'docker info --format {{.ServerVersion}}',
                    status: 'failed',
                    stdout: '',
                    stderr: 'Cannot connect to the Docker daemon'
                };
            }
            return {
                command: executable + ' ' + args.join(' '),
                status: 'passed',
                stdout: executable === 'docker' ? 'Docker version 29.7.2\n' : 'ok\n',
                stderr: ''
            };
        },
        portListening: async () => false
    };
    const result = await service.preflight(plan, options);
    const docker = result.checks.find(check => check.code === 'docker');
    assert.equal(result.ok, false);
    assert.equal(docker.status, 'failed');
    assert.match(docker.fix, /Start Docker Desktop/);
    assert.match(service.renderPreflight(result), /Start Docker Desktop/);
});

test('execute writes resumable evidence with injected stages', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-execute-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--action=execute',
        '--yes',
        '--execution-level=preflight',
        '--application-name=Evidence App',
        '--apps=axis'
    ]);
    const service = {
        ...installer,
        prepareRepositories: () => [{ repository: 'nodics.ai', action: 'reused' }],
        rebrandGeneratedApplications: () => ['evidence-app.startio/.nodics-installer-identity.json'],
        writeWorkspaceManifest: () => ({ manifestPath: path.join(workspace, '.nodics-workspace.json') }),
        installFrameworkDependencies: () => ({ status: 'passed', command: 'npm ci' }),
        configureApplicationProject: () => ({ status: 'passed', command: 'nodics project:validate' }),
        installDependencies: () => [{ status: 'passed', command: 'npm ci' }],
        preflight: async () => ({ operation: 'local-setup-preflight', ok: true, checks: [{ code: 'node', status: 'passed' }] }),
        runTopologyPreflight: () => ({ status: 'passed', command: 'nodics project:run topology:preflight' })
    };
    const plan = service.createSetupPlan(options);
    const result = await service.executeSetup(plan, options);
    assert.equal(result.ok, true);
    assert.equal(result.summary.backendProject, 'evidence-app.startio');
    assert(result.summary.nextCommands.some(command => command.includes('--action=status')));
    assert(fs.existsSync(plan.evidencePath));
    const evidence = JSON.parse(fs.readFileSync(plan.evidencePath, 'utf8'));
    assert.deepEqual(evidence.steps.map(step => step.code), [
        'download',
        'rebrand',
        'workspace-manifest',
        'vendor-boundary',
        'install-framework',
        'install',
        'configure',
        'preflight',
        'topology-preflight'
    ]);
});

test('rebrand rewrites generated topology frontend roots', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-topology-'));
    const projectPath = path.join(workspace, 'acme.startio');
    const axisPath = path.join(workspace, 'nodics.axis');
    const companyPath = path.join(workspace, 'acme.web');
    const commercePath = path.join(workspace, 'acme.apparel');
    fs.mkdirSync(projectPath, { recursive: true });
    fs.mkdirSync(axisPath, { recursive: true });
    fs.mkdirSync(companyPath, { recursive: true });
    fs.mkdirSync(commercePath, { recursive: true });
    fs.writeFileSync(path.join(axisPath, '.env.example'), 'AXIS_PROJECT_CODE=nodics.kickoff\n');
    fs.writeFileSync(path.join(companyPath, '.env.example'), 'NEXUS_DEV_PORT=3200\n');
    fs.writeFileSync(path.join(projectPath, 'package.json'), JSON.stringify({ name: 'nodics.kickoff' }, null, 2));
    fs.writeFileSync(path.join(projectPath, 'nodics.project.json'), JSON.stringify({
        topology: {
            groups: {
                frontends: [
                    { code: 'axis', label: 'Axis', cwd: '{workspaceRoot}/nodics.exp/nodics.axis' },
                    { code: 'nexus', label: 'Nexus', cwd: '{workspaceRoot}/nodics.exp/nodics.nexus' },
                    { code: 'agora', label: 'Agora', cwd: '{workspaceRoot}/nodics.exp/nodics.agora.apparel' }
                ]
            }
        }
    }, null, 2));
    const projectDescriptorBefore = fs.readFileSync(path.join(projectPath, 'nodics.project.json'), 'utf8');
    ['kickoffCore', 'kickoffApi', 'kickoffInt'].forEach(moduleName => {
        fs.mkdirSync(path.join(projectPath, 'modules', moduleName), { recursive: true });
        fs.writeFileSync(path.join(projectPath, 'modules', moduleName, 'package.json'), JSON.stringify({ name: moduleName }, null, 2));
    });
    const serverConfigPath = path.join(projectPath, 'envs', 'kickoffLocal', 'platformServer', 'config');
    fs.mkdirSync(serverConfigPath, { recursive: true });
    fs.writeFileSync(path.join(serverConfigPath, 'properties.js'),
        "module.exports = { activeModules: { modules: ['nodics.kickoff', 'kickoffCore'] } };\n");
    const dockerPath = path.join(projectPath, 'envs', 'kickoffDockerLocal', 'docker');
    fs.mkdirSync(dockerPath, { recursive: true });
    fs.writeFileSync(path.join(dockerPath, 'backend.Dockerfile'),
        'ENV=kickoffDockerLocal\nCOPY nodics.kickoff /workspace/nodics.kickoff\n');
    fs.writeFileSync(path.join(dockerPath, 'compose.yaml'), [
        'name: nodics-kickoff-docker-local',
        'x-backend: &backend',
        '  image: nodics/kickoff-backend:docker-local',
        'services:',
        '  axis:',
        '    build: { args: { FRONTEND_PROJECT: nodics.exp/nodics.axis } }',
        '  nexus:',
        '    build: { args: { FRONTEND_PROJECT: nodics.exp/nodics.nexus } }',
        'networks:',
        '  public: { name: nodics-kickoff-docker-local-public }',
        ''
    ].join('\n'));
    const dataPath = path.join(projectPath, 'modules', 'nexus.web', 'modules', 'nexusWebData', 'data');
    fs.mkdirSync(dataPath, { recursive: true });
    fs.writeFileSync(path.join(dataPath, 'content.js'), "module.exports = { text: 'nodics.kickoff checksum payload' };\n");
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--accelerator=apparel'
    ]);
    installer.renameProjectIdentityPaths(projectPath, options);
    installer.updateProjectTopologyIdentity(projectPath, options);
    installer.rebrandProjectFiles(projectPath, options);
    installer.configureFrontendEnvironmentFiles({ ...options, accelerator: 'common' });
    assert.equal(fs.readFileSync(path.join(projectPath, 'nodics.project.json'), 'utf8'), projectDescriptorBefore);
    const renamedServerConfigPath = path.join(projectPath, 'envs', 'acmeLocal', 'platformServer', 'config');
    assert(!fs.existsSync(path.join(projectPath, 'modules', 'kickoffCore')));
    assert(!fs.existsSync(path.join(projectPath, 'modules', 'kickoffApi')));
    assert(!fs.existsSync(path.join(projectPath, 'modules', 'kickoffInt')));
    assert(!fs.existsSync(path.join(projectPath, 'envs', 'kickoffLocal')));
    assert(fs.existsSync(path.join(projectPath, 'modules', 'acmeCore')));
    assert(fs.existsSync(path.join(projectPath, 'modules', 'acmeApi')));
    assert(fs.existsSync(path.join(projectPath, 'modules', 'acmeInt')));
    assert(fs.existsSync(path.join(projectPath, 'envs', 'acmeLocal')));
    assert(!fs.existsSync(path.join(projectPath, 'envs', 'acmeDockerLocal')));
    assert(!fs.existsSync(path.join(projectPath, 'envs', 'kickoffDockerLocal')));
    assert.match(fs.readFileSync(path.join(renamedServerConfigPath, 'properties.js'), 'utf8'), /'acme\.startio'/);
    assert.match(fs.readFileSync(path.join(renamedServerConfigPath, 'properties.js'), 'utf8'), /'acmeCore'/);
    assert.doesNotMatch(fs.readFileSync(path.join(renamedServerConfigPath, 'properties.js'), 'utf8'), /kickoffCore|kickoffLocal/);
    assert.match(fs.readFileSync(path.join(dataPath, 'content.js'), 'utf8'), /nodics\.kickoff checksum payload/);
    assert(!fs.existsSync(path.join(axisPath, '.env')));
    assert.match(fs.readFileSync(path.join(companyPath, '.env'), 'utf8'), /NEXUS_PLATFORM_BASE_URL=http:\/\/localhost:4300/);
    assert.match(fs.readFileSync(path.join(commercePath, '.env'), 'utf8'), /AGORA_SOLUTION=apparel/);
});

test('local bootstrap acceptance capabilities are project-declared', () => {
    const installerSource = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'installer.js'), 'utf8');
    const acme = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--project-name=acme.startio'
    ]);
    const kickoff = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Nodics Kickoff',
        '--project-name=nodics.kickoff'
    ]);

    const acmeCapabilities = installer.localBootstrapAcceptanceCapabilities(acme);
    const kickoffCapabilities = installer.localBootstrapAcceptanceCapabilities(kickoff);

    assert.equal(installer.starterTemplateAcceptanceCapabilities(acme).expectDocumentation, false);
    assert.equal(installer.starterTemplateAcceptanceCapabilities(kickoff).expectDocumentation, true);
    assert.deepEqual(acmeCapabilities.documentationPacks.map(pack => pack.code), [
        'nodicsDocumentation',
        'axisDocumentation'
    ]);
    assert.equal(acmeCapabilities.axisSmoke.expectDocumentation, false);
    assert(!acmeCapabilities.axisSmoke.routes.includes('/docs/nodics-kickoff'));
    assert(kickoffCapabilities.documentationPacks.some(pack => pack.code === 'kickoffDocumentation'));
    assert.equal(kickoffCapabilities.axisSmoke.expectDocumentation, true);
    assert(kickoffCapabilities.axisSmoke.routes.includes('/docs/nodics-kickoff'));
    assert(
        !installerSource.includes(["options.application.projectName", " === 'nodics.kickoff'"].join('')),
        'local acceptance capabilities must come from starter metadata, not a hard-coded output project name'
    );
    assert(
        installerSource.includes('STARTER_TEMPLATE_REGISTRY') &&
            installerSource.includes('generatedProject') &&
            installerSource.includes('preservedIdentity'),
        'starter templates must declare generated-project and preserved-identity capabilities separately'
    );
});

test('local bootstrap capability validation gives beginner-readable errors', () => {
    const errors = installer.validateLocalBootstrapCapabilities({
        documentationPacks: [{
            code: '',
            profileCode: 'docs',
            minimumRoutes: -1,
            navigationComponent: 'nav',
            site: 'site',
            path: 'docs'
        }],
        contentPacks: {},
        axisSmoke: {
            expectModules: 'yes',
            expectDocumentation: false,
            cronLifecycle: true,
            processLifecycle: true,
            routes: ['docs']
        }
    });
    assert(errors.includes('acceptance.localBootstrap.documentationPacks[0].code must be a non-empty string.'));
    assert(errors.includes('acceptance.localBootstrap.documentationPacks[0].path must start with /.'));
    assert(errors.includes('acceptance.localBootstrap.documentationPacks[0].minimumRoutes must be a non-negative integer.'));
    assert(errors.includes('acceptance.localBootstrap.contentPacks must be an array.'));
    assert(errors.includes('acceptance.localBootstrap.axisSmoke.expectModules must be true or false.'));
    assert(errors.includes('acceptance.localBootstrap.axisSmoke.routes[0] must start with /.'));
});

test('starter template descriptor can override built-in capabilities', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-template-descriptor-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio'
    ]);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    installer.writeJsonFile(path.join(options.application.projectPath, 'nodics.installer.json'), {
        acceptance: {
            generatedProject: {
                documentationPacks: [],
                routes: ['/docs/customer-template'],
                expectDocumentation: false
            }
        }
    });

    const capabilities = installer.localBootstrapAcceptanceCapabilities(options);

    assert(capabilities.axisSmoke.routes.includes('/docs/customer-template'));
    assert(!capabilities.axisSmoke.routes.includes('/docs/nodics-kickoff'));
});

test('docker mode first run keeps only the Docker Local environment', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-docker-env-'));
    const projectPath = path.join(workspace, 'acme.startio');
    const localPath = path.join(projectPath, 'envs', 'kickoffLocal');
    const dockerPath = path.join(projectPath, 'envs', 'kickoffDockerLocal', 'docker');
    fs.mkdirSync(localPath, { recursive: true });
    fs.mkdirSync(dockerPath, { recursive: true });
    fs.writeFileSync(path.join(localPath, 'marker.txt'), 'kickoffLocal\n');
    fs.writeFileSync(path.join(dockerPath, 'backend.Dockerfile'),
        'ENV=kickoffDockerLocal\nCOPY nodics.kickoff /workspace/nodics.kickoff\n');
    fs.writeFileSync(path.join(dockerPath, 'compose.yaml'), [
        'name: nodics-kickoff-docker-local',
        'services:',
        '  axis:',
        '    build: { args: { FRONTEND_PROJECT: nodics.exp/nodics.axis } }',
        '  nexus:',
        '    build: { args: { FRONTEND_PROJECT: nodics.exp/nodics.nexus } }',
        'networks:',
        '  public: { name: nodics-kickoff-docker-local-public }',
        ''
    ].join('\n'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--mode=docker',
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--accelerator=apparel'
    ]);

    installer.renameProjectIdentityPaths(projectPath, options);
    installer.rebrandProjectFiles(projectPath, options);

    assert(!fs.existsSync(path.join(projectPath, 'envs', 'kickoffLocal')));
    assert(!fs.existsSync(path.join(projectPath, 'envs', 'acmeLocal')));
    assert(fs.existsSync(path.join(projectPath, 'envs', 'acmeDockerLocal')));
    const dockerFile = fs.readFileSync(path.join(projectPath, 'envs', 'acmeDockerLocal', 'docker', 'backend.Dockerfile'), 'utf8');
    assert.match(dockerFile, /ENV=acmeDockerLocal/);
    assert.match(dockerFile, /COPY acme\.startio \/workspace\/acme\.startio/);
    assert.doesNotMatch(dockerFile, /kickoffDockerLocal|nodics\.kickoff/);
    const dockerCompose = fs.readFileSync(path.join(projectPath, 'envs', 'acmeDockerLocal', 'docker', 'compose.yaml'), 'utf8');
    assert.match(dockerCompose, /name: nodics-acme-docker-local/);
    assert.match(dockerCompose, /FRONTEND_PROJECT: nodics\.axis/);
    assert.match(dockerCompose, /FRONTEND_PROJECT: acme\.web/);
    assert.match(dockerCompose, /nodics-acme-docker-local-public/);
    assert.doesNotMatch(dockerCompose, /nodics-kickoff-docker-local|nodics\.exp\/nodics\.(axis|nexus)/);
});

test('resumed evidence refreshes requested execution context', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-resume-'));
    const downloadOptions = installer.parseOptions([
        '--workspace=' + workspace,
        '--action=execute',
        '--yes',
        '--execution-level=download',
        '--application-name=Resume App',
        '--apps=axis'
    ]);
    const service = {
        ...installer,
        prepareRepositories: () => [{ repository: 'nodics.ai', action: 'reused' }],
        rebrandGeneratedApplications: () => ['resume-app.startio/.nodics-installer-identity.json'],
        installFrameworkDependencies: () => ({ status: 'passed', command: 'npm ci' }),
        configureApplicationProject: () => ({ status: 'passed', command: 'nodics project:validate' }),
        installDependencies: () => [{ status: 'passed', command: 'npm ci' }]
    };
    const downloadPlan = service.createSetupPlan(downloadOptions);
    await service.executeSetup(downloadPlan, downloadOptions);

    const installOptions = installer.parseOptions([
        '--workspace=' + workspace,
        '--action=execute',
        '--yes',
        '--execution-level=install',
        '--application-name=Resume App',
        '--apps=axis'
    ]);
    const installPlan = service.createSetupPlan(installOptions);
    await service.executeSetup(installPlan, installOptions);

    const evidence = JSON.parse(fs.readFileSync(installPlan.evidencePath, 'utf8'));
    assert.equal(evidence.executionLevel, 'install');
    assert.equal(evidence.plan.beginnerChoices.application.name, 'Resume App');
    assert(evidence.steps.some(step => step.code === 'install'));
});

test('start execution rechecks live topology even when evidence has a prior start', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-start-resume-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--action=execute',
        '--yes',
        '--execution-level=start',
        '--application-name=Resume Start',
        '--apps=axis'
    ]);
    let startCalls = 0;
    const service = {
        ...installer,
        prepareRepositories: () => [{ repository: 'nodics.ai', action: 'reused' }],
        rebrandGeneratedApplications: () => ['resume-start.startio/.nodics-installer-identity.json'],
        installFrameworkDependencies: () => ({ status: 'passed', command: 'npm ci' }),
        configureApplicationProject: () => ({ status: 'passed', command: 'nodics project:validate' }),
        installDependencies: () => [{ status: 'passed', command: 'npm ci' }],
        preflight: async () => ({ operation: 'local-setup-preflight', ok: true, checks: [{ code: 'node', status: 'passed' }] }),
        runTopologyPreflight: () => ({ status: 'passed', command: 'nodics project:run topology:preflight' }),
        readTopologyStatus: () => ({
            status: {
                supervisor: 'NOT_RUNNING',
                runtimes: [{ code: 'platform', ready: false, ownership: 'NONE' }]
            }
        }),
        startTopology: async () => {
            startCalls += 1;
            return {
                status: 'passed',
                topology: {
                    supervisor: 'RUNNING',
                    runtimes: [{ code: 'platform', ready: true, ownership: 'THIS_SUPERVISOR' }]
                }
            };
        }
    };
    const plan = service.createSetupPlan(options);
    fs.mkdirSync(path.dirname(plan.evidencePath), { recursive: true });
    fs.writeFileSync(plan.evidencePath, JSON.stringify({
        operation: 'local-setup-execution',
        steps: [{
            code: 'start',
            label: 'Start topology',
            stageVersion: '0.4.0:detached-topology-start-v1',
            status: 'passed'
        }]
    }, null, 2));

    await service.executeSetup(plan, options);

    assert.equal(startCalls, 1);
    const evidence = JSON.parse(fs.readFileSync(plan.evidencePath, 'utf8'));
    const startSteps = evidence.steps.filter(step => step.code === 'start');
    assert.equal(startSteps.length, 1);
    assert.equal(startSteps[0].stageVersion, '0.7.2:detached-topology-start-v1');
    assert.equal(startSteps[0].result.status, 'passed');
});

test('from-step and retry-failed prune resumable evidence before execution', () => {
    const evidence = {
        steps: [
            { code: 'download', status: 'passed' },
            { code: 'install', status: 'passed' },
            { code: 'start', status: 'failed' },
            { code: 'acceptance', status: 'failed' }
        ]
    };
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--from-step=install',
        '--retry-failed'
    ]);

    const prepared = installer.prepareEvidenceForResume(evidence, options);

    assert.deepEqual(prepared.steps.map(step => step.code), ['download']);
});

test('acceptance level requires approval and runs the approved owner command once', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-acceptance-level-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--action=execute',
        '--yes',
        '--execution-level=acceptance',
        '--approve-publications',
        '--application-name=Acceptance Level',
        '--apps=axis'
    ]);
    let acceptanceCalls = 0;
    const service = {
        ...installer,
        prepareRepositories: () => [{ repository: 'nodics.ai', action: 'reused' }],
        rebrandGeneratedApplications: () => ['acceptance-level.startio/.nodics-installer-identity.json'],
        assertVendorRepositoriesUnmodified: () => ({ status: 'passed' }),
        installFrameworkDependencies: () => ({ status: 'passed', command: 'npm ci' }),
        configureApplicationProject: () => ({ status: 'passed', command: 'nodics project:validate' }),
        installDependencies: () => [{ status: 'passed', command: 'npm ci' }],
        preflight: async () => ({ operation: 'local-setup-preflight', ok: true, checks: [{ code: 'node', status: 'passed' }] }),
        runTopologyPreflight: () => ({ status: 'passed', command: 'nodics project:run topology:preflight' }),
        readTopologyStatus: () => ({
            status: {
                supervisor: 'RUNNING',
                runtimes: [{ code: 'platform', ready: true, ownership: 'THIS_SUPERVISOR' }]
            }
        }),
        runGuidedInitialization: () => ({ status: 'passed', operation: 'guided-initialization' }),
        runAcceptanceChecks: () => {
            acceptanceCalls += 1;
            return { status: 'passed', command: 'nodics project:run acceptance:local' };
        }
    };

    const plan = service.createSetupPlan(options);
    assert(plan.commands.some(command => command.stage === 'acceptance' &&
        command.command === 'nodics project:run acceptance:local --execute --approve-publications' &&
        command.env.NODICS_ACCEPTANCE_PROFILE === options.acceptanceProfile &&
        command.env.NODICS_AXIS_ROOT === undefined));
    const result = await service.executeSetup(plan, options);

    assert.equal(result.ok, true);
    assert.equal(acceptanceCalls, 1);
    assert(result.evidence.steps.some(step => step.code === 'acceptance' && step.status === 'passed'));
});

test('start action operates on topology without running setup pipeline', async () => {
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--action=start',
        '--yes'
    ]);
    let started = false;
    let executed = false;
    const service = {
        ...installer,
        ensureTopologyStarted: async () => {
            started = true;
            return { status: 'passed' };
        },
        executeSetup: async () => {
            executed = true;
            return { ok: true };
        },
        printResult: () => {}
    };

    await service.run([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--action=start',
        '--yes'
    ], { input: { isTTY: false }, output: { isTTY: false } });

    assert.equal(options.executionLevel, 'start');
    assert.equal(started, true);
    assert.equal(executed, false);
});

test('doctor returns prerequisite fix guidance', async () => {
    const workspace = path.join(os.tmpdir(), 'nodics-installer-doctor-test');
    const options = installer.parseOptions(['--workspace=' + workspace, '--action=doctor']);
    const plan = installer.createSetupPlan(options);
    const result = await installer.preflight(plan, options);
    assert(result.checks.some(check => check.code === 'mongodb'));
    assert(result.checks.some(check => check.code === 'redis'));
    assert(result.checks.some(check => check.code === 'elasticsearch'));
    assert(installer.renderDoctor(result).includes('Nodics Installer doctor'));
});

test('doctor fix writes only installer metadata', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-doctor-fix-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--action=doctor',
        '--fix',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    const result = installer.safeDoctorFixes(plan, options);
    assert.equal(result.operation, 'local-doctor-fix');
    assert(result.fixed.includes('.nodics-workspace.json'));
    assert(fs.existsSync(path.join(workspace, '.nodics-workspace.json')));
    assert.match(result.rule, /never installs dependencies/);
});

test('plan output writes structured dry-run report', async () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-output-'));
    const outputPath = path.join(workspace, 'setup-plan.json');
    const originalLog = console.log;
    try {
        console.log = () => {};
        await installer.run([
            '--workspace=' + path.join(workspace, 'root'),
            '--application-name=Acme',
            '--project-name=acme.startio',
            '--output=' + outputPath,
            '--json'
        ], { input: { isTTY: false }, output: { isTTY: false } });
    } finally {
        console.log = originalLog;
    }
    const report = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    assert.equal(report.operation, 'local-setup-plan');
    assert.equal(report.beginnerChoices.application.projectName, 'acme.startio');
});

test('version action exposes supported actions without requiring workspace validation', async () => {
    const result = installer.versionInfo();
    assert.equal(result.operation, 'local-installer-version');
    assert.equal(result.packageName, '@nodics/installer');
    assert.equal(result.version, '0.7.2');
    assert(result.actions.includes('status'));
    assert(result.actions.includes('repair'));
    assert(result.actions.includes('add-environment'));
    assert(result.actions.includes('add-module'));
    assert(result.actions.includes('add-site'));
    assert(result.actions.includes('inventory'));
    assert(result.actions.includes('support-bundle'));
    assert(result.actions.includes('upgrade-check'));
    assert(result.actions.includes('self-check'));
    assert(result.actions.includes('cleanup-workspace'));
    assert(result.actions.includes('uninstall'));
    assert(result.actions.includes('backup'));
    assert(result.actions.includes('rollback'));
    assert(result.actions.includes('workspace-manifest'));
    assert(result.actions.includes('update-vendors'));
    assert(result.actions.includes('diff-review'));
    assert(result.actions.includes('data-readiness'));
    assert(result.actions.includes('publishing-check'));
    assert(result.actions.includes('health'));
    assert(result.actions.includes('troubleshooting'));
    assert(result.mutatingActions.includes('clean'));
    assert(result.mutatingActions.includes('support-bundle'));
    assert(result.mutatingActions.includes('backup'));
    assert(result.mutatingActions.includes('rollback'));
    assert(result.mutatingActions.includes('cleanup-workspace'));
    assert(result.mutatingActions.includes('workspace-manifest'));
    assert(result.mutatingActions.includes('update-vendors'));
    assert(result.mutatingActions.includes('add-site'));
    assert.match(installer.renderVersion(result), /Mutating actions require --yes/);
});

test('self-check reports package readiness without changing npm identity', () => {
    const options = installer.parseOptions(['--workspace=/tmp/nodicsRoot', '--action=self-check']);
    const plan = installer.createSetupPlan(options);
    const result = installer.selfCheck(plan, options);
    assert.equal(result.operation, 'local-installer-self-check');
    assert.equal(result.npmNpxReview.status, 'review-only');
    assert.match(result.npmNpxReview.rule, /Do not change package identity/);
    assert(result.files.every(file => file.status === 'passed'));
    assert.match(installer.renderSelfCheck(result), /npm\/npx review: review-only/);
});

test('troubleshooting action exposes beginner failure catalog', async () => {
    const result = installer.troubleshootingStatus();
    assert.equal(result.operation, 'local-setup-troubleshooting');
    assert(result.failures.some(failure => failure.code === 'docker-daemon'));
    assert(result.failures.some(failure => failure.code === 'media-reference-missing'));
    assert.match(installer.renderTroubleshooting(result), /Docker Desktop/);
});

test('operational failures include beginner import diagnostics', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-diagnostics-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio'
    ]);
    const artifactPath = path.join(
        options.application.projectPath,
        'envs',
        'acmeLocal',
        'wcmsStagedServer',
        'temp',
        'import',
        'core',
        'error',
        'agoraComponentMediaData_js_0_0.js'
    );
    fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
    fs.writeFileSync(artifactPath, 'Media reference was not found\n');
    const error = new Error('Command failed: nodics project:run acceptance:guided-initialization');
    error.commandResult = {
        command: 'nodics project:run acceptance:guided-initialization',
        cwd: options.application.projectPath,
        exitCode: 1,
        stdout: 'Import completed with record-level errors',
        stderr: 'Media reference was not found in agoraComponentMediaData',
        status: 'failed'
    };

    const result = installer.runOperationalStep(options, 'initialize', () => {
        throw error;
    });

    assert.equal(result.status, 'failed');
    assert.equal(result.diagnosis.code, 'media-reference-missing');
    assert.deepEqual(result.diagnosis.evidence, [artifactPath]);
    assert.match(installer.renderOperationalAction('Nodics guided initialization', result),
        /WCMS component media data/);
});

test('status summarizes evidence repositories topology and urls', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-status-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--apps=axis'
    ]);
    const plan = installer.createSetupPlan(options);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    installer.writeEvidence(plan.evidencePath, {
        operation: 'local-setup-evidence',
        action: 'start',
        executionLevel: 'start',
        release: 'development',
        startedAt: '2026-08-24T00:00:00.000Z',
        finishedAt: '2026-08-24T00:01:00.000Z',
        steps: [{ code: 'start', status: 'passed', timestamp: '2026-08-24T00:01:00.000Z' }]
    });
    const service = {
        ...installer,
        readTopologyStatus: () => ({
            status: {
                supervisor: 'RUNNING',
                runtimes: [{ code: 'platform', port: 4300, ready: true, ownership: 'THIS_SUPERVISOR' }]
            }
        }),
        repositoryStatus: repository => ({ name: repository.name, path: repository.targetPath, exists: false, gitCheckout: false })
    };

    const status = service.setupStatus(plan, options);

    assert.equal(status.operation, 'local-setup-status');
    assert.equal(status.ok, true);
    assert.equal(status.evidence.exists, true);
    assert.equal(status.expectedUrls.platform, 'http://localhost:4300');
    assert.match(service.renderStatus(status), /Nodics Installer status ready/);
});

test('logs action reads topology log excerpts by runtime', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-logs-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--runtime=platform',
        '--lines=2'
    ]);
    const stateDirectory = path.join(options.application.projectPath, 'envs', 'acmeLocal', 'generated', 'local-topology');
    fs.mkdirSync(stateDirectory, { recursive: true });
    fs.writeFileSync(path.join(stateDirectory, 'platform.log'), 'one\ntwo\nthree\n');
    fs.writeFileSync(path.join(stateDirectory, 'commerce.log'), 'ignored\n');

    const result = installer.logsStatus(options);

    assert.equal(result.operation, 'local-setup-logs');
    assert.equal(result.logs.length, 1);
    assert.equal(result.logs[0].runtime, 'platform');
    assert.match(result.logs[0].excerpt, /two\nthree/);
});

test('logs action groups beginner failure signals', () => {
    const signals = installer.logSignals('Error: listen EADDRINUSE: address already in use\nECONNREFUSED\n');
    assert(signals.some(signal => signal.code === 'port-conflict'));
    assert(signals.some(signal => signal.code === 'dependency-not-listening'));
    assert(signals.some(signal => signal.code === 'runtime-error'));
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-logs-explain-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--explain'
    ]);
    const stateDirectory = path.join(options.application.projectPath, 'envs', 'acmeLocal', 'generated', 'local-topology');
    fs.mkdirSync(stateDirectory, { recursive: true });
    fs.writeFileSync(path.join(stateDirectory, 'platform.log'), 'Error: listen EADDRINUSE: address already in use\n');
    const logs = installer.logsStatus(options);
    assert.match(logs.explain.summary, /port-conflict/);
    assert.match(installer.renderLogs(logs), /Explanation:/);
});

test('clean removes generated runtime directories only when topology is stopped', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-clean-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--action=clean',
        '--yes'
    ]);
    const stateDirectory = path.join(options.application.projectPath, 'envs', 'acmeLocal', 'generated', 'local-topology');
    const dockerGenerated = path.join(options.application.projectPath, 'envs', 'acmeDockerLocal', 'generated');
    fs.mkdirSync(stateDirectory, { recursive: true });
    fs.mkdirSync(dockerGenerated, { recursive: true });
    const service = {
        ...installer,
        readTopologyStatus: () => ({
            status: {
                supervisor: 'NOT_RUNNING',
                runtimes: [{ code: 'platform', ready: false, ownership: 'NONE' }]
            }
        })
    };

    const result = service.cleanGeneratedRuntime(options);

    assert.equal(result.operation, 'local-setup-clean');
    assert.equal(fs.existsSync(stateDirectory), false);
    assert.equal(fs.existsSync(dockerGenerated), false);
});

test('clean refuses while topology is ready', () => {
    const options = installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--action=clean',
        '--yes'
    ]);
    const service = {
        ...installer,
        readTopologyStatus: () => ({
            status: {
                supervisor: 'RUNNING',
                runtimes: [{ code: 'platform', ready: true, ownership: 'THIS_SUPERVISOR' }]
            }
        })
    };
    assert.throws(() => service.cleanGeneratedRuntime(options), /Refusing to clean/);
});

test('inventory upgrade-check support-bundle and cleanup use generated metadata safely', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-enterprise-actions-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--action=cleanup-workspace',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    fs.mkdirSync(options.application.companySitePath, { recursive: true });
    fs.mkdirSync(options.application.commerceSitePath, { recursive: true });
    fs.mkdirSync(options.application.axisPath, { recursive: true });
    installer.writeJsonFile(path.join(options.application.projectPath, '.nodics-installer-lock.json'),
        installer.installerLock(plan, options));
    installer.writeJsonFile(path.join(options.application.projectPath, '.nodics-installer-identity.json'), {
        kind: 'customer-project',
        applicationCode: 'acme',
        projectName: 'acme.startio',
        localEnvironmentName: 'acmeLocal'
    });
    installer.writeJsonFile(path.join(options.application.companySitePath, '.nodics-installer-identity.json'), { kind: 'company-site' });
    installer.writeJsonFile(path.join(options.application.commerceSitePath, '.nodics-installer-identity.json'), { kind: 'commerce-site' });
    installer.writeEvidence(plan.evidencePath, installer.createEvidence(plan, options));

    const service = {
        ...installer,
        readTopologyStatus: () => ({ status: { supervisor: 'NOT_RUNNING', runtimes: [] } }),
        collectLogFiles: () => []
    };
    const inventory = service.workspaceInventory(options);
    const upgrade = service.upgradeCheck(plan, options);
    const support = service.supportBundle(plan, options);
    assert(fs.existsSync(path.join(support.bundleRoot, 'support.json')));
    assert(fs.existsSync(path.join(support.bundleRoot, 'manifest.json')));
    assert.doesNotMatch(fs.readFileSync(path.join(support.bundleRoot, 'support.json'), 'utf8'),
        new RegExp(installer.escapeRegExp(os.homedir())));
    const supportManifest = installer.readJsonFile(path.join(support.bundleRoot, 'manifest.json'));
    assert.equal(supportManifest.algorithm, 'sha256');
    assert(supportManifest.files.some(file => file.path === 'support.json'));
    const cleanup = service.cleanupWorkspace(plan, options);

    assert.equal(inventory.operation, 'local-workspace-inventory');
    assert(inventory.items.some(item => item.name === 'acme.startio' && item.projectCode === 'acme.startio'));
    assert(inventory.items.some(item => item.name === 'acme.startio' && item.generated === true));
    assert.equal(upgrade.operation, 'local-upgrade-check');
    assert.equal(upgrade.findings.length, 0);
    assert.equal(support.operation, 'local-support-bundle');
    assert(cleanup.removed.includes(options.application.projectPath));
    assert(cleanup.protectedRoots.includes('nodics.axis'));
    assert(fs.existsSync(cleanup.backup.manifestPath));
    assert(fs.existsSync(options.application.axisPath));
    assert(!fs.existsSync(options.application.projectPath));
});

test('backup and rollback restore generated customer roots without touching vendors', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-backup-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--apps=axis',
        '--action=backup',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    fs.mkdirSync(options.application.axisPath, { recursive: true });
    installer.writeJsonFile(path.join(options.application.projectPath, '.nodics-installer-identity.json'), {
        kind: 'customer-project'
    });
    fs.writeFileSync(path.join(options.application.projectPath, 'custom.txt'), 'before\n');
    fs.writeFileSync(path.join(options.application.axisPath, '.env'), 'vendor should stay\n');

    const backup = installer.createGeneratedBackup(plan, options, 'test');
    fs.writeFileSync(path.join(options.application.projectPath, 'custom.txt'), 'after\n');
    options.backupId = backup.id;
    const rollback = installer.rollbackGeneratedBackup(plan, options);

    assert.equal(backup.operation, 'local-generated-root-backup');
    assert.equal(backup.entries.length, 1);
    assert.equal(rollback.operation, 'local-generated-root-rollback');
    assert.deepEqual(rollback.restored, [options.application.projectPath]);
    assert.equal(fs.readFileSync(path.join(options.application.projectPath, 'custom.txt'), 'utf8'), 'before\n');
    assert.equal(fs.readFileSync(path.join(options.application.axisPath, '.env'), 'utf8'), 'vendor should stay\n');
    assert.match(installer.renderBackup(backup), /Roots: 1/);
    assert.match(installer.renderRollback(rollback), /Restored: 1/);
});

test('workspace manifest diff data publishing health and vendor update actions are bounded', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-actions-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--company-site-name=acme.web',
        '--commerce-site-name=acme.apparel',
        '--accelerator=apparel',
        '--apps=axis'
    ]);
    const plan = installer.createSetupPlan(options);
    [options.application.projectPath, options.application.companySitePath, options.application.commerceSitePath,
        options.application.axisPath, path.join(workspace, 'nodics.ai')].forEach(root => {
        fs.mkdirSync(root, { recursive: true });
    });
    installer.writeJsonFile(path.join(options.application.projectPath, 'package.json'), {});
    fs.mkdirSync(path.dirname(installer.projectBridge(options)), { recursive: true });
    fs.writeFileSync(installer.projectBridge(options), '');
    installer.writeJsonFile(path.join(options.application.projectPath, 'data', 'manifest.json'), { packages: [] });
    installer.writeJsonFile(path.join(options.application.projectPath, 'modules', 'mediaPack', 'data', 'manifest.json'), { packages: [] });
    fs.writeFileSync(path.join(options.application.projectPath, 'data', 'media-reference.json'), '{}\n');
    installer.writeInstallerIdentity(options.application.projectPath, { kind: 'customer-project', applicationName: 'Acme' });

    const calls = [];
    const service = {
        ...installer,
        isGitCheckout: () => true,
        assertCleanCheckout: () => {},
        switchRelease: () => {},
        repositoryEvidence: repository => ({ repository: repository.name, branch: repository.release, commit: 'abc123' }),
        readTopologyStatus: () => ({
            status: {
                supervisor: 'RUNNING',
                runtimes: [
                    { code: 'wcmsStaged', ready: true, ownership: 'THIS_SUPERVISOR' },
                    { code: 'wcmsOnline', ready: true, ownership: 'THIS_SUPERVISOR' },
                    { code: 'process', ready: true, ownership: 'THIS_SUPERVISOR' }
                ]
            }
        }),
        runCommand: (command, args, commandOptions) => {
            calls.push([command, ...(args || [])].join(' '));
            if (args.includes('--list-commands')) return { status: 'passed', stdout: JSON.stringify({
                state: 'PASSED', commands: ['acceptance:media-seed', 'acceptance:guided-initialization', 'acceptance:local']
            }) };
            if (command === 'curl') {
                return { status: 'passed', stdout: '200', stderr: '' };
            }
            return { status: 'passed', stdout: '', stderr: '', cwd: commandOptions && commandOptions.cwd };
        }
    };

    const manifest = service.writeWorkspaceManifest(plan, options);
    const diff = service.diffReview(plan, options);
    const data = service.dataReadinessStatus(plan, options);
    const publishing = service.publishingCheck(plan, options);
    const health = service.healthCheck(plan, options);
    const update = service.updateVendors(plan, options);

    assert.equal(manifest.operation, 'local-workspace-manifest');
    assert(fs.existsSync(path.join(workspace, '.nodics-workspace.json')));
    assert.equal(diff.operation, 'local-diff-review');
    assert.equal(data.operation, 'local-data-readiness');
    assert.equal(data.ok, true);
    assert.equal(data.schemaOwnership.status, 'passed');
    assert.equal(data.idempotency.status, 'passed');
    assert.equal(publishing.operation, 'local-publishing-check');
    assert.equal(publishing.ok, true);
    assert.equal(publishing.readiness.schemaOwnership.status, 'passed');
    assert.equal(publishing.readiness.idempotency.status, 'passed');
    assert.equal(health.operation, 'local-runtime-health');
    assert.equal(health.ok, true);
    assert.equal(update.operation, 'local-update-vendors');
    assert.deepEqual(update.updated.map(repository => repository.repository).sort(), ['nodics.ai', 'nodics.axis']);
    assert(calls.some(command => command.includes('git fetch origin --prune')));
    assert(!calls.some(command => command.includes('acme.startio') && command.includes('git pull')));
});

test('expansion allows generated customer changes but rejects vendor repository changes', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-vendor-boundary-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio'
    ]);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    childProcess.execFileSync('git', ['init'], { cwd: options.application.projectPath, stdio: 'ignore' });
    fs.writeFileSync(path.join(options.application.projectPath, 'generated-change.txt'), 'customer-owned\n');
    assert.doesNotThrow(() => installer.assertProjectReadyForExpansion(options));

    const axisPath = path.join(workspace, 'nodics.axis');
    fs.mkdirSync(axisPath, { recursive: true });
    childProcess.execFileSync('git', ['init'], { cwd: axisPath, stdio: 'ignore' });
    fs.writeFileSync(path.join(axisPath, '.env'), 'AXIS_PROJECT_CODE=acme.startio\n');
    assert.throws(() => installer.assertProjectReadyForExpansion(options), /Vendor-owned repository boundary violation/);
});

test('add-environment copies one requested environment and writes expansion evidence', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-add-env-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--action=add-environment',
        '--environment-name=acmeQa',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    const sourceConfigPath = path.join(options.application.projectPath, 'envs', 'acmeLocal', 'platformServer', 'config');
    fs.mkdirSync(sourceConfigPath, { recursive: true });
    fs.writeFileSync(path.join(sourceConfigPath, 'properties.js'), "module.exports = { environment: 'acmeLocal' };\n");
    installer.writeJsonFile(path.join(options.application.projectPath, 'envs', 'acmeLocal', 'package.json'), {
        name: 'acmeLocal',
        index: '1001.10'
    });
    installer.writeJsonFile(path.join(options.application.projectPath, 'envs', 'acmeLocal', 'platformServer', 'package.json'), {
        name: 'platformServer',
        index: '1001.11'
    });
    installer.writeEvidence(plan.evidencePath, installer.createEvidence(plan, options));

    const result = installer.addEnvironment(plan, options);

    assert.equal(result.operation, 'local-expansion-add-environment');
    assert.equal(result.environmentName, 'acmeQa');
    assert(fs.existsSync(path.join(options.application.projectPath, 'envs', 'acmeQa')));
    assert(fs.existsSync(path.join(options.application.projectPath, 'envs', 'acmeQa', 'README.md')));
    assert(fs.existsSync(path.join(options.application.projectPath, 'envs', 'acmeQa', 'AGENTS.md')));
    assert.match(fs.readFileSync(path.join(options.application.projectPath, 'envs', 'acmeQa', 'platformServer', 'config', 'properties.js'), 'utf8'), /acmeQa/);
    assert.match(fs.readFileSync(path.join(options.application.projectPath, 'envs', 'acmeQa', 'AGENTS.md'), 'utf8'), /customer-owned local environment/);
    assert(fs.existsSync(result.backup.manifestPath));
    assert.equal(installer.readJsonFile(path.join(options.application.projectPath, 'envs', 'acmeQa', 'package.json')).index, '1002.10');
    assert.equal(installer.readJsonFile(path.join(options.application.projectPath, 'envs', 'acmeQa', 'platformServer', 'package.json')).index, '1002.11');
    assert(!fs.existsSync(path.join(options.application.projectPath, 'nodics.project.json')));
    const evidence = installer.readEvidence(result.evidencePath);
    assert.equal(evidence.entries[0].action, 'add-environment');
    assert.equal(evidence.entries[0].environmentName, 'acmeQa');
    assert.equal(evidence.entries[0].fromEnvironment, 'acmeLocal');
    assert.equal(evidence.entries[0].environmentProfile, 'local-dev');
});

test('add-module creates a module-shaped customer backend module', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-add-module-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--action=add-module',
        '--module-name=acmeLoyalty',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    installer.writeEvidence(plan.evidencePath, installer.createEvidence(plan, options));

    // Installer is tested standalone. The real generator/receiver pair is covered with a Framework checkout.
    const runner = Object.create(installer);
    runner.runProjectCommand = (selected, operation, args) => {
        assert.equal(operation, 'structure:generate');
        const values = Object.fromEntries(args.map(arg => arg.slice(2).split('=')));
        assert.equal(values.path, path.join(options.application.projectPath, 'modules', options.moduleName));
        assert.equal(values.index, '3100.14');
        assert.equal(values.description, 'General customer capability module.');
        if (process.env.NODICS_FRAMEWORK_ROOT) {
            runner.projectBridge = () => path.resolve(process.env.NODICS_FRAMEWORK_ROOT,
                'nodics.foundation/modules/nTooling/bin/nodics-project.js');
            const [bin, argv, context] = installer.projectInvocation.call(runner, selected, operation, args);
            context.env.NODICS_FRAMEWORK_ROOT = process.env.NODICS_FRAMEWORK_ROOT;
            return installer.runCommand(bin, argv, context);
        }
        fs.mkdirSync(path.join(values.path, 'config'), { recursive: true });
        installer.writeJsonFile(path.join(values.path, 'package.json'), { name: values.name, index: values.index,
            nodics: { kind: values.kind, displayName: 'Acme Loyalty', runtimeModule: true } });
        for (const file of ['nodics.js', 'AGENTS.md', 'README.md', 'config/properties.js'])
            fs.writeFileSync(path.join(values.path, file), values.description);
    };
    const result = runner.addModule(plan, options);

    assert.equal(result.operation, 'local-expansion-add-module');
    assert.equal(result.moduleName, 'acmeLoyalty');
    const modulePath = path.join(options.application.projectPath, 'modules', 'acmeLoyalty');
    assert(fs.existsSync(path.join(modulePath, 'package.json')));
    assert(fs.existsSync(path.join(modulePath, 'nodics.js')));
    assert(fs.existsSync(path.join(modulePath, 'README.md')));
    assert(fs.existsSync(path.join(modulePath, 'AGENTS.md')));
    assert(fs.existsSync(path.join(modulePath, 'llm', 'contracts', 'README.md')));
    assert(fs.existsSync(path.join(modulePath, 'llm', 'examples', 'README.md')));
    assert(fs.existsSync(path.join(modulePath, 'test', 'README.md')));
    assert(fs.existsSync(path.join(modulePath, 'config', 'properties.js')));
    assert(fs.existsSync(result.backup.manifestPath));
    const packageJson = installer.readJsonFile(path.join(modulePath, 'package.json'));
    assert.equal(packageJson.name, 'acmeLoyalty');
    assert.equal(packageJson.index, '3100.14');
    assert.equal(packageJson.nodics.runtimeModule, true);
    assert.equal(packageJson.nodics.loadableByNodicsModuleLoader, undefined);
    assert.equal(packageJson.nodics.displayName, 'Acme Loyalty');
    assert.equal(packageJson.nodics.runtime, undefined);
    assert.equal(packageJson.nodics.kind, 'capability');
    assert.equal(packageJson.nodics.owner, undefined);
    assert.equal(packageJson.nodics.presetSummary, undefined);
    assert.equal(packageJson.dependencies, undefined);
    assert.match(fs.readFileSync(path.join(modulePath, 'README.md'), 'utf8'), /General customer capability module/);
    assert(fs.readFileSync(path.join(modulePath, 'llm', 'contracts', 'README.md'), 'utf8').length > 0);
    assert(!fs.existsSync(path.join(options.application.projectPath, 'nodics.project.json')));
    const evidence = installer.readEvidence(result.evidencePath);
    assert.equal(evidence.entries[0].action, 'add-module');
    assert.equal(evidence.entries[0].moduleName, 'acmeLoyalty');
    assert.equal(evidence.entries[0].modulePreset, 'capability');
});

test('add-site creates one requested customer site from template and records topology metadata', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-installer-add-site-'));
    const options = installer.parseOptions([
        '--workspace=' + workspace,
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--action=add-site',
        '--site-name=acme.outlet',
        '--site-type=commerce',
        '--accelerator=apparel',
        '--clone=existing',
        '--yes'
    ]);
    const plan = installer.createSetupPlan(options);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    fs.writeFileSync(path.join(options.application.projectPath, '.env.example'), 'NODICS_FRAMEWORK_ROOT=../nodics.ai\n');
    const templatePath = path.join(workspace, 'nodics.exp', 'nodics.agora.apparel');
    fs.mkdirSync(templatePath, { recursive: true });
    fs.writeFileSync(path.join(templatePath, 'package.json'), JSON.stringify({
        name: 'nodics.agora.apparel',
        version: '0.0.0'
    }, null, 2));
    fs.writeFileSync(path.join(templatePath, 'README.md'), '# Nodics Agora Apparel\n`nodics.agora.apparel`\n');
    fs.writeFileSync(path.join(templatePath, 'index.html'), '<title>Agora</title>\n');
    fs.writeFileSync(path.join(templatePath, '.env.example'), 'AGORA_SOLUTION=apparel\n');
    installer.writeEvidence(plan.evidencePath, installer.createEvidence(plan, options));

    const result = installer.addSite(plan, options);

    assert.equal(result.operation, 'local-expansion-add-site');
    assert.equal(result.siteName, 'acme.outlet');
    assert.equal(result.siteType, 'commerce');
    assert.equal(result.sitePreset, 'apparel');
    assert.equal(result.frontendPort, 3400);
    assert.equal(result.install.status, 'passed');
    assert(fs.existsSync(result.backup.manifestPath));
    const sitePath = path.join(workspace, 'acme.outlet');
    assert.equal(installer.readJsonFile(path.join(sitePath, 'package.json')).name, 'acme.outlet');
    assert.equal(fs.readFileSync(path.join(sitePath, 'README.md'), 'utf8'), '# Acme Outlet\n`acme.outlet`\n');
    assert.match(fs.readFileSync(path.join(sitePath, 'AGENTS.md'), 'utf8'), /customer-owned `commerce` site/);
    const environment = fs.readFileSync(path.join(sitePath, '.env'), 'utf8');
    assert.match(environment, /^AGORA_SOLUTION=apparel$/m);
    assert.match(environment, /^VITE_AGORA_APPAREL_PORT=3400$/m);
    assert(!fs.existsSync(path.join(options.application.projectPath, 'nodics.project.json')));
    assert(!fs.existsSync(path.join(options.application.projectPath, '.env')));
    const evidence = installer.readEvidence(result.evidencePath);
    assert.equal(evidence.entries[0].action, 'add-site');
    assert.equal(evidence.entries[0].siteName, 'acme.outlet');
    assert.equal(evidence.entries[0].siteType, 'commerce');
    assert.equal(evidence.entries[0].sitePreset, 'apparel');
    assert.equal(evidence.entries[0].frontendPort, 3400);
});

test('CLI prints structured JSON', () => {
    const output = childProcess.execFileSync(process.execPath,
        [path.join(repoRoot, 'bin', 'nodics-installer.js'), '--workspace=/tmp/nodicsRoot', '--json'],
        { cwd: repoRoot, encoding: 'utf8' });
    const parsed = JSON.parse(output);
    assert.equal(parsed.operation, 'local-setup-plan');
    assert.equal(parsed.installer.packageName, '@nodics/installer');
    assert.equal(parsed.installer.version, '0.7.2');
});

test('text plan warns beginners not to customize vendor-owned repositories', () => {
    const plan = installer.createSetupPlan(installer.parseOptions([
        '--workspace=/tmp/nodicsRoot',
        '--application-name=Acme',
        '--accelerator=apparel'
    ]));
    const text = installer.renderTextPlan(plan);
    assert.match(text, /Vendor-owned repository boundary/);
    assert.match(text, /Do not customize: nodics\.ai, nodics\.axis/);
    assert.match(text, /future Nodics upgrades and migrations/);
});

test('CLI prints beginner-readable JSON errors without stack traces', () => {
    assert.throws(() => childProcess.execFileSync(process.execPath, [
        path.join(repoRoot, 'bin', 'nodics-installer.js'),
        '--workspace=/tmp/nodicsRoot',
        '--action=add-site',
        '--yes',
        '--site-name=acme.outlet',
        '--application-name=Acme',
        '--project-name=acme.startio',
        '--json'
    ], { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), error => {
        const parsed = JSON.parse(error.stderr);
        assert.equal(parsed.operation, 'local-installer-error');
        assert.equal(parsed.ok, false);
        assert.match(parsed.error, /Expansion requires existing setup evidence/);
        assert.doesNotMatch(error.stderr, /at Object\./);
        return true;
    });
});

test('release workflow validates installer package', () => {
    const workflowPath = path.join(repoRoot, '.github', 'workflows', 'release-check.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    assert.match(workflow, /development/);
    assert.match(workflow, /npm test/);
    assert.match(workflow, /node --check src\/installer\.js/);
    assert.match(workflow, /npm run publish:check/);
    assert.match(workflow, /npm pack --dry-run/);
    assert.match(workflow, /actions\/upload-artifact@v4/);
    assert(fs.existsSync(path.join(repoRoot, 'scripts', 'remote-npx-smoke.js')));
});


test('Native readiness verifies installed commands and parses supervisor status without npm aliases', t => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'installer-commands-'));
    t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
    const options = installer.parseOptions(['--workspace=' + workspace, '--environment-profile=local-demo',
        '--accelerator=apparel', '--execution-level=acceptance']);
    fs.mkdirSync(options.application.projectPath, { recursive: true });
    installer.writeJsonFile(path.join(options.application.projectPath, 'package.json'), {
        scripts: { 'acceptance:local': 'echo unrelated' }
    });
    const bridge = installer.projectBridge(options);
    fs.mkdirSync(path.dirname(bridge), { recursive: true });
    fs.writeFileSync(bridge, '');
    const service = { ...installer, runCommand(command, args, context) {
        assert.equal(command, process.execPath);
        assert.equal(context.cwd, options.application.projectPath);
        assert.equal(context.env.NODICS_FRAMEWORK_ROOT, path.join(workspace, 'nodics.ai'));
        assert.equal(args[0], bridge);
        if (args[1] === 'project:validate') {
            assert.deepEqual(args.slice(2), ['--list-commands']);
            return { status: 'passed', stdout: JSON.stringify({
                state: 'PASSED', commands: ['acceptance:guided-initialization', 'acceptance:media-seed']
            }) };
        }
        assert.deepEqual(args.slice(1), ['project:run', 'topology:status']);
        return { status: 'passed', stdout: '[nodics-project] command: project:run\n{"supervisor":"RUNNING"}' };
    } };
    assert.deepEqual(service.idempotencyReadiness(options).missingCommands, ['acceptance:local']);
    assert.equal(service.readTopologyStatus(options).status.supervisor, 'RUNNING');
});

test('installer plans and executes the same approved commands without implicit reset or approval', async () => {
    const base = ['--workspace=/tmp/no-install', '--environment-profile=local-demo', '--accelerator=apparel'];
    const review = installer.parseOptions([...base, '--execution-level=acceptance']);
    const plan = installer.createSetupPlan(review);
    assert.ok(plan.commands.findIndex(item => item.stage === 'configure') > plan.commands.findLastIndex(item => item.stage === 'install'));
    assert.deepEqual(plan.commands.filter(item => item.requires).map(item => item.script),
        ['acceptance:guided-initialization', 'acceptance:local']);
    assert.ok(!plan.commands.some(item => item.command.includes('--approve-publications')));
    assert.equal(installer.publishingReadiness(review).requires, '--approve-publications');
    const common = { ...review, accelerator: 'common' };
    assert.deepEqual(installer.guidedCommands(common), []);
    assert.deepEqual(installer.guidedCommands({ ...common, executionLevel: 'initialize' }).map(item => item.command),
        ['nodics project:run acceptance:media-seed --scope=website --execute']);
    for (const action of ['initialize', 'acceptance', 'execute']) {
        const options = installer.parseOptions([...base, '--action=' + action, '--execution-level=acceptance', '--yes']);
        assert.throws(() => installer.createSetupPlan(options), /--approve-publications/);
    }
    const calls = [];
    const preview = (command, args) => {
        assert.equal(command, process.execPath);
        assert.equal(args[0], installer.projectBridge(review));
        return ['nodics', ...args.slice(1)].join(' ');
    };
    const service = { ...installer, runCommand(command, args, options) {
        calls.push({ command: preview(command, args), env: options.env });
        return { status: 'passed' };
    }, spawnDetachedCommand(command, args) { calls.push({ command: preview(command, args) }); },
    waitForTopologyReady: async () => ({ status: 'ready' }) };
    assert.throws(() => service.runGuidedInitialization(review), /--yes/);
    assert.throws(() => service.runGuidedInitialization({ ...review, yes: true }), /--approve-publications/);
    assert.equal(calls.length, 0);
    const approved = installer.parseOptions([...base, '--action=execute', '--execution-level=acceptance', '--yes', '--approve-publications']);
    await service.startTopology(approved);
    service.runGuidedInitialization(approved);
    service.runAcceptanceChecks(approved);
    assert.deepEqual(calls.map(call => call.command), [
        'nodics project:run topology:start',
        'nodics project:run acceptance:media-seed --scope=website --execute',
        'nodics project:run acceptance:media-seed --scope=commerce --execute',
        'nodics project:run acceptance:guided-initialization --execute --approve-publications',
        'nodics project:run acceptance:local --execute --approve-publications'
    ]);
    assert.deepEqual(installer.createSetupPlan(approved).commands.filter(item => ['start','initialize','acceptance'].includes(item.stage))
        .map(item => item.command), calls.map(call => call.command));
    assert.equal(calls[1].env.NODICS_NEXUS_MEDIA_IMPORT_ONLINE, 'false');
    assert.equal(calls[4].env.NODICS_ACCEPTANCE_PROFILE, 'standard');
});

test('the generated project delegates documentation binding to the owner and leaves runtime files untouched', t => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-starter-docs-'));
    t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
    const application = installer.createApplicationIdentity({ applicationName: 'Retail', workspace, accelerator: 'apparel' });
    const root = application.projectPath;
    const file = path.join(root, 'data', 'manifest.json');
    const cli = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'nodics.cmd' : 'nodics');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(cli, '', { mode: 0o755 });
    const saved = path.join(root, 'envs', 'retailLocal', 'platformServer', 'runtimeData', 'media', 'record.json');
    const source = { module: 'nodics.kickoff' };
    installer.writeJsonFile(file, source);
    installer.writeJsonFile(saved, source);
    installer.rebrandProjectFiles(root, { application });
    assert.deepEqual(installer.readJsonFile(saved), source);
    assert.deepEqual(installer.readJsonFile(file), source);
    const calls = [];
    const service = { ...installer, runProjectCommand: (_, command, args) => calls.push([command, ...args]) };
    service.configureApplicationProject({}, { workspace, application });
    assert.deepEqual(calls, [['project:data-manifests', '--bind-documentation-from=nodics.kickoff'], ['project:validate']]);
    installer.writeJsonFile(file, { module: application.projectName });
    service.configureApplicationProject({}, { workspace, application });
    assert.deepEqual(calls.slice(2), [['project:validate']]);
});

test('starter checks follow the new environment without rebranding evidence or existing partner suites', t => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-project-checks-'));
    t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
    const application = installer.createApplicationIdentity({ applicationName: 'Retail', workspace, accelerator: 'apparel' });
    const root = application.projectPath;
    const suiteFile = path.join(root, 'test', 'suites.json');
    const packageFile = path.join(root, 'package.json');
    const fixture = path.join(root, 'test', 'fixtures', 'approval.json');
    const reference = [{ suite: 'native-files' }, { suite: 'prepare' }];
    const checks = [
        { tool: 'project:validate', environment: 'kickoffLocal' },
        { tool: 'quality:ownership' },
        { tool: 'docs:check', environment: 'kickoffLocal' }
    ];
    installer.writeJsonFile(suiteFile, { 'native-local': [...checks, ...reference], full: reference, retail: ['test/shop.test.js'] });
    installer.writeJsonFile(packageFile, { name: 'nodics.kickoff', scripts: {
        'test:waste-http': 'node test/wasteHttpRuntimeSmoke.test.mjs', 'retail:check': 'node test/shop.test.js'
    } });
    installer.writeJsonFile(fixture, { origin: 'kickoffLocal' });
    const bytes = fs.readFileSync(fixture);
    installer.selectCustomerChecks(root, { application });
    const suites = installer.readJsonFile(suiteFile);
    assert.deepStrictEqual(suites.full, [{ suite: 'native-local' }]);
    assert.deepStrictEqual(suites['native-local'], [
        { tool: 'project:validate', environment: 'retailLocal' },
        { tool: 'quality:ownership' },
        { tool: 'docs:check', environment: 'retailLocal' }
    ]);
    assert.deepStrictEqual(suites.retail, ['test/shop.test.js']);
    assert.deepStrictEqual(installer.readJsonFile(packageFile).scripts, { 'retail:check': 'node test/shop.test.js' });
    assert.deepStrictEqual(fs.readFileSync(fixture), bytes);
    installer.writeJsonFile(packageFile, { name: application.projectName });
    installer.writeJsonFile(suiteFile, { 'native-local': checks, full: [{ suite: 'retail' }] });
    assert.deepStrictEqual(installer.selectCustomerChecks(root, { application }), []);
    assert.deepStrictEqual(installer.readJsonFile(suiteFile).full, [{ suite: 'retail' }]);
});
