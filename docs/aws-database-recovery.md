# Temporary cutover to the recovered RDS database

The November 27 snapshot was restored outside Terraform. This change only selects
the database used by the existing ECS containers. It does not restore a snapshot,
create or import a database, change either RDS instance, or reconcile state.

## Application configuration

Set these required inputs in the ignored `infra/aws/terraform.tfvars`:

```hcl
app_database_endpoint   = "RECOVERED_RDS_HOSTNAME"
app_database_secret_arn = "RECOVERED_RDS_MANAGED_SECRET_ARN"
```

The local input file has been populated with the recovered endpoint and secret ARN
supplied for this cutover. Keep deployment-specific values out of the example file.
Both inputs are required, with no fallback to the original instance. The hostname
must not include a scheme, port, or path. The ARN must not include `:password::`;
Terraform appends that selector to both containers' secret references.

The API uses `jdbc:postgresql://HOST:5432/career_compass?sslmode=require` and
`DATABASE_USER=compass`. The AI service uses the same hostname, `PGDATABASE=career_compass`,
`PGUSER=compass`, and `PGSSLMODE=require`. Only ECS's execution role retrieves
the password; Terraform does not read the secret value. Endpoint and secret ARN
metadata can appear in plans/state, but this change does not put the password there.
Cognito, Resend, S3, networking, and all three Docker image references are unchanged.
No Docker image rebuild is needed for this configuration change.

## Verify before a later deployment

- Confirm the recovered instance is private (`PubliclyAccessible=false`), in the
  existing VPC and private DB subnet group. Its security group must allow TCP 5432
  from the ECS application security group only. The current ECS egress permits
  PostgreSQL only within the existing VPC CIDR. An available database alone does
  not prove that ECS can connect to it. Snapshot restores can select default
  security/parameter groups; inspect the actual restored instance.
- Confirm the new RDS-managed secret is active in ca-central-1, belongs to the
  recovered instance, and contains the `compass` master credentials. Do not copy
  the password into Terraform, shell history, or logs.
- The existing permissions assume the default Secrets Manager KMS key. If the
  secret uses a customer-managed key, separately review and grant execution-role
  `kms:Decrypt` access to that exact key, including its key policy, before rollout.
- Keep the existing image references and `enable_service=true`. Deploying the
  configuration later requires the execution-role policy update, a new task
  definition revision, and an ECS service rollout. Running tasks keep their old
  settings until replaced. Secret rotation also requires fresh tasks.
- After rollout, check API startup/Flyway validation, actual application reads,
  and an AI database-backed request. The ALB's nginx `/health` check alone does
  not establish database readiness. V1-V5 are the migrations currently in source;
  no migrations or application code are changed here. Use the existing restored
  identities/workspaces; do not reimport accounts or reset migration history.

## Remaining drift and reconciliation

`aws_db_instance.main` in `data.tf` is deliberately unchanged and still describes
the original `career-compass` instance. The recovered instance has no Terraform
resource or import block, so this change cannot manage or recreate that restored
instance. Do not rename `var.name` or the original DB identifier to the recovered
identifier, and do not change a state binding as part of the temporary cutover.

The original instance's actual status and any suspension-related drift have not
been checked by a live plan. A full-stack plan can still propose creating the
original database if AWS reports it missing, modifying it if its settings differ,
or changes elsewhere in the stack. Leaving its resource unchanged is not a
guarantee that a future full-stack apply will leave it alone. Do not apply a plan
containing any RDS create/update/delete/replace action during this cutover.

For an exceptional recovery rollout, a later operator can prepare a targeted
plan for `aws_iam_role_policy.secrets`, `aws_ecs_task_definition.main`, and
`aws_ecs_service.main`. The new application references do not depend on the
original DB, but targeting includes other dependencies: review every action and
stop if either database or unrelated infrastructure would change. This is not
a replacement for reviewing a full plan and reconciling drift afterward.
No live plan, apply, refresh, import, or state command was run for this change.

Later, take protected backups and inventory both instances and the Terraform
state. Decide whether to keep the recovered instance externally managed or bring
it under a separate Terraform resource address with configuration matching its
actual settings. Only with explicit approval should that import/state work occur;
review for a no-change database plan before managing it. Resolve ownership and
retention of the original instance separately. Do not delete either to make a
plan look clean.

## References

- [ECS secret injection and task restarts](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html)
- [Execution-role Secrets Manager and KMS permissions](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_execution_IAM_role.html)
- [RDS snapshot restore considerations](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_RestoreFromSnapshot.html)
- [Terraform targeting for exceptional recovery](https://developer.hashicorp.com/terraform/tutorials/state/resource-targeting)
