provider "aws" {
  region = "us-east-1"
}

# VPC Configuration
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.0.0"

  name = "cyber-arena-vpc"
  cidr = "10.0.0.0/16"

  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

  enable_nat_gateway = true
  single_nat_gateway = true
}

# EKS Cluster
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "19.15.3"

  cluster_name    = "cyber-arena-prod"
  cluster_version = "1.27"

  vpc_id                         = module.vpc.vpc_id
  subnet_ids                     = module.vpc.private_subnets
  cluster_endpoint_public_access = true

  eks_managed_node_group_defaults = {
    ami_type = "AL2_x86_64"
  }

  eks_managed_node_groups = {
    # High-performance nodes for the Python Backend and Celery workers
    backend_nodes = {
      name = "backend-node-group"
      instance_types = ["c6i.xlarge"]
      min_size     = 2
      max_size     = 10
      desired_size = 3
    }
    # General compute nodes for Redis, Ingress, and Frontend hosting
    general_nodes = {
      name = "general-node-group"
      instance_types = ["m6i.large"]
      min_size     = 2
      max_size     = 5
      desired_size = 2
    }
  }
}

output "cluster_endpoint" {
  value = module.eks.cluster_endpoint
}

output "cluster_name" {
  value = module.eks.cluster_name
}
