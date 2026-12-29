terraform {

  backend "azurerm" {
    use_azuread_auth = true
    # ARM_TENANT_ID, ARM_CLIENT_ID & ARM_CLIENT_SECRET is configured as environment variables
    storage_account_name = "tfstatetsg"
    container_name       = "terraform-practice"
    key                  = "api-app.terraform.tfstate"
  }


  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.2.0"
    }
    azapi = {
      source = "Azure/azapi"
      version = ">=2.12.0"
    }
  }

  required_version = ">= 1.1.0"
}

provider "azurerm" {
  features {
    key_vault {
      purge_soft_delete_on_destroy    = true
      recover_soft_deleted_key_vaults = true
    }
  }
}