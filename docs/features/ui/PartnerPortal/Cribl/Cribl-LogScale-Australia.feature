Feature: Cribl workgroup provisioning with dual-server LogScale routing

  Background:
    Given the system has two LogScale servers configured
    And the "us" server is the default LogScale server
    And the "au" server is the Australian LogScale server
    And every partner already has a workspace in Cribl

   Scenario Outline: Creating a subscription on the Logscale server creates the respective location repository
    Given the company "ACME" has no active subscription
    When a subscription for 'Infrastructure Device(server)' is created for "ACME" on the "<server_region>" LogScale server
    Then a LogScale repository should be created on the "<server_region>" server for "ACME"
    And the LogScale repository for '<other_server>' server should be deleted
    And the CompanySiem, HumioRepoParser, and HumioRepoApiToken records for the "<other_server>" server should be removed
    And a CompanySiem record should be created pointing to the "<server_region>" Siem
    And a HumioRepoParser and HumioRepoApiToken should be created for the "<server_region>" repository
    And the Cribl workgroup should be created in the partner workspace with the "<server_region>" ingest URL and token
    Example: server region
        | server_region | other_server |
        | us            | au           |
        | au            | us           |

  # ── Cribl workgroup provisioning ───────────────────────────────────────────
  Scenario Outline: Workgroup is provisioned with LogScale credentials for an company
    Given the company "ACME" has a CompanySiem pointing to the "<server_region>" Siem
    And a valid HumioRepoApiToken exists for "ACME" on the "<server_region>" server
    When the SetupCriblResourcesJob is executed for "ACME"
    Then the output "out_logscale-01" in the workgroup should have the "<server_region>" ingest URL
    And the output "out_logscale-01" should have the "<server_region>" ingest token for "ACME"
    Example: server region
        | server_region |
        | us            |
        | au            |

  Scenario: CreateCriblWorkspacesCommand dispatches jobs with correct server credentials
    Given the partner has logscale_region "<server_region>"
    And the partner has 3 active company subscriptions in respective "<server_region>" LogScale servers
    When the command "cribl:create-workspaces" is executed
    Then 3 SetupCriblResourcesJob jobs should be dispatched
    And each job should carry the "<server_region>" server ingest URL
    And each job should carry the "<server_region>" specific ingest token for its company
  
  Scenario: CreateCriblWorkspacesCommand skips companies without valid SIEM credentials
    Given the partner has logscale_region "<server_region>"
    And one of the partner's companies has no HumioRepoApiToken
    When the command "cribl:create-workspaces" is executed
    Then no job should be dispatched for the company without credentials
    And an error should be logged indicating the missing API token in server
    And the remaining companies should still have their jobs dispatched
    Example: server region
        | server_region |
        | us            |
        | au            |

  Scenario Outline: Workgroup names do not collide between AU and US servers
    Given the company "acme" has a workgroup "acme" on the "<server_region>" server
    When a new subscription is created for "acme" on the "<other_server>" server
    Then the new workgroup name should be unique and distinguishable
    And no naming conflict should occur in the partner's Cribl workspace
    Example: server region
        | server_region | other_server |
        | us            | au           |
        | au            | us           |

  # ── Cleanup jobs ──────────────────────────────────────────────────────────
  Scenario Outline: AutoRemoveLogScaleRepositoriesJob removes the repository from the correct server
    Given the parnter has cancelled the "Infrastructure Device(Server)" subscription
    And the LogScale repository exists on the "<server_region>" server
    When the AutoRemoveLogScaleRepositoriesJob runs
    Then the repository should be deleted from the "<server_region>" server
    And the repository should NOT be searched on the "<other_server>" server
    Example: server region
        | server_region | other_server |
        | us            | au           |
        | au            | us           |

  Scenario Outline: AutoRemoveLogScaleRepositoriesJob does not affect active subscriptions
    Given the parnter has an active subscription on the "<server_region>" server
    When the AutoRemoveLogScaleRepositoriesJob runs
    Then no repository should be deleted for the partner on either server
    Example: server region
        | server_region |
        | us            |
        | au            |