job "apex" {
  datacenters = ["dc1"]
  type = "service"
  reschedule {
     delay          = "30s"
     delay_function = "constant"
     unlimited      = true
  }
  update {
      max_parallel = 1
      min_healthy_time = "10s"
      healthy_deadline = "1m"
      auto_revert = false
      auto_promote = true
      canary = 1
      health_check = "checks"
  }
  group "apex" {
    count = 2
    spread {
      attribute = "${node.unique.id}"
      weight = 100
    }
    network {
      port "apex" {
        to = 80
      }
    }
    task "apex" {
      driver = "docker"
  #   service {
  #      port = "apex"
  #      address_mode = "driver"
  #      provider = "nomad"
  #      check {
  #          type = "http"
  #          name = "health"
  #          path = "/health"
  #          interval = "10s"
  #          timeout  = "5s"

  #          check_restart {
  #             limit = 3
  #              grace = "90s"
  #             ignore_warnings = false
  #          }
  #      }
  #    }
      template {
        data = <<EOF
        {{- with nomadVar "nomad/jobs/apex/apex/apex" -}}
          export APP_NAME="{{ .app_name }}"
          export NACOS_GROUP="{{ .nacos_group }}"
          export NACOS_NAMESPACE="{{ .nacos_namespace }}"
        {{- end }}
        EOF
        destination = "secrets/env"
        env = true
      }
      config {
        network_mode = "cloud_net"
        image = "10.17.14.161:12888/apex:${IMAGE_VERSION}"
      }
      
      restart {
          interval         = "2m"
          attempts         = 2
          delay            = "15s"
          mode             = "fail"
          render_templates = false
      }

      resources {
        cpu    = 500 # 0.5 CPU
        memory = 512 # 256MB memory
      }
    }
  }
}