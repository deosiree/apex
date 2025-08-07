job "apex" {
  datacenters = ["dc1"]
  type = "service"
  update {
      max_parallel = 1
      min_healthy_time = "10s"
      healthy_deadline = "3m"
      auto_revert = false
	  auto_promote = true
      canary = 1
      health_check = "task_states"
  }
  group "apex" {
    count = 2
#    network {
#        port apex {
#            static= 7099
#            to = 80
#        }
#    }
    task "apex" {
      driver = "docker"

      config {
        network_mode = "cloud_net"
#        ports = ["apex"]
        image = "10.17.14.161:12888/apex:${IMAGE_VERSION}"
        volumes = [
            ""/home/shr/config/apex/config.yaml:/app/manifest/config/config.yaml""
        ]
      }

      resources {
        cpu    = 500 # 0.5 CPU
        memory = 512 # 256MB memory
      }
    }
  }
}
