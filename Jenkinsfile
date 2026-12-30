pipeline {
  agent any

  triggers {
    githubPush()
    pollSCM('H/2 * * * *') // fallback if GitHub webhook can't reach Jenkins
  }

  options { timestamps() }

  environment {
    AWS_DEFAULT_REGION = 'ap-southeast-2'
    NAME_PREFIX        = 'taha'      // student name used in Terraform (taha-dev-frontend)
    BACKEND_PORT       = '5000'
    SSH_USER           = 'ubuntu'
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Install & Test') {
      steps {
        sh 'if [ -f package-lock.json ]; then npm ci; else npm install; fi'
        sh 'npm run lint --if-present'
        sh 'CI=true npm test --if-present'
      }
    }

    stage('Find servers') {
      steps {
        script {
          env.FE_IP = sh(returnStdout: true, script: "aws ec2 describe-instances --filters Name=tag:Name,Values=${NAME_PREFIX}-dev-frontend Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].PublicIpAddress' --output text").trim()
          env.BE_IP = sh(returnStdout: true, script: "aws ec2 describe-instances --filters Name=tag:Name,Values=${NAME_PREFIX}-dev-backend Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].PublicIpAddress' --output text").trim()
          echo "Frontend=${env.FE_IP}  Backend=${env.BE_IP}"
        }
      }
    }

    stage('Build') {
      steps {
        sh '''
          export REACT_APP_API_URL="http://$BE_IP:$BACKEND_PORT"
          export VITE_API_URL="http://$BE_IP:$BACKEND_PORT"
          npm run build
        '''
      }
    }

    stage('Deploy (SSH + Nginx)') {
      steps {
        sshagent(['app-ssh-key']) {
          sh '''
            if [ -d dist ]; then OUT=dist; else OUT=build; fi
            SSH_OPTS="-o StrictHostKeyChecking=no"
            ssh $SSH_OPTS $SSH_USER@$FE_IP 'cloud-init status --wait || true'
            rsync -az --delete -e "ssh $SSH_OPTS" $OUT/ $SSH_USER@$FE_IP:/tmp/site/
            scp $SSH_OPTS nginx/default.conf $SSH_USER@$FE_IP:/tmp/default.conf
            ssh $SSH_OPTS $SSH_USER@$FE_IP 'sudo rsync -a --delete /tmp/site/ /var/www/html/ && sudo cp /tmp/default.conf /etc/nginx/sites-available/default && sudo nginx -t && sudo systemctl reload nginx'
          '''
        }
      }
    }

    stage('Smoke test') {
      steps {
        sh '''
          code=$(curl -s -o /dev/null -w '%{http_code}' --retry 5 --retry-delay 3 --retry-connrefused http://$FE_IP/)
          echo "HTTP $code"
          [ "$code" = "200" ]
        '''
      }
    }
  }

  post {
    success { echo "Frontend pipeline SUCCESS -> http://${env.FE_IP}/" }
    failure { echo 'Frontend pipeline FAILED' }
  }
}
