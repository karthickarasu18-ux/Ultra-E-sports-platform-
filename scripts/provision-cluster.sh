#!/bin/bash
set -e

echo "============================================================"
echo "CYBER ARENA ENTERPRISE - CLUSTER PROVISIONING SCRIPT"
echo "============================================================"

# Ensure terraform is installed
if ! command -v terraform &> /dev/null; then
    echo "[ERROR] Terraform could not be found. Please install it first."
    exit 1
fi

# Ensure AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "[ERROR] AWS CLI could not be found. Please install it first."
    exit 1
fi

echo "[1/4] Initializing Terraform state..."
cd terraform
terraform init

echo "[2/4] Applying Terraform configuration (Provisioning AWS EKS)..."
# In a real run, you'd use 'terraform apply -auto-approve'
terraform apply

echo "[3/4] Configuring kubectl for the new cluster..."
CLUSTER_NAME=$(terraform output -raw cluster_name)
aws eks --region us-east-1 update-kubeconfig --name "$CLUSTER_NAME"

echo "[4/4] Deploying Base Kubernetes Manifests..."
cd ..
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/redis.yaml

echo "Waiting for databases to initialize (30s)..."
sleep 30

kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/celery.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml

echo "============================================================"
echo "PROVISIONING COMPLETE!"
echo "Check your ingress controller IP to access the Cyber Arena."
echo "============================================================"
