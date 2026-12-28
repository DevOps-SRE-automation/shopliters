variable "resource_group_name" {
  default = "dairy-app-rg"
}

variable "region_name" {
  default = "southindia"
}

variable "app_environment_name" {
  default = "dev-dairy-app"
}

variable "log_workspace_name" {
  default = "dev-diary-app-log-analytics"
}

variable "container_app_name" {
  default = "dev-dairy-api-app"
}

variable "container_app_identity_name" {
  default = "dev-dairy-app-key-vault-identity"
}

variable "sql_database_server" {
    default = "dev-dairy-db-server"
}

variable "sql_admin_password" {
    type = string
    sensitive = true
    ephemeral = true
}

variable "sql_database_name" {
    default = "dairy-db"
}