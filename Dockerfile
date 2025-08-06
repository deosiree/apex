FROM 10.17.14.161:12888/nginx:latest
WORKDIR /home
COPY dist.tar.gz /home/
COPY default.conf /etc/nginx/conf.d/
RUN tar -zxvf dist.tar.gz \
    && rm dist.tar.gz
